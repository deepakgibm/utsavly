import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  GoneException,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventStatus, GiftIntentType, Prisma } from '@prisma/client';
import { CollaboratorPermission } from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { hashTokenWithPepper } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';

class CreateGiftDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  imageUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  category?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  targetAmount?: number;

  @IsString()
  @IsOptional()
  @MaxLength(10)
  currency?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  externalUrl?: string;

  @IsBoolean()
  @IsOptional()
  isVisible?: boolean;

  @IsInt()
  @Min(1)
  @IsOptional()
  quantity?: number;

  @IsBoolean()
  @IsOptional()
  allowMultiplePledges?: boolean;
}

class GuestGiftIntentDto {
  @IsEnum(GiftIntentType)
  intentType!: GiftIntentType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  pledgeAmount?: number;

  @IsString()
  @IsOptional()
  @MaxLength(400)
  note?: string;
}

@Injectable()
export class GiftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get pepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

  listHostGifts(eventId: string) {
    return this.prisma.giftItem.findMany({
      where: { eventId, deletedAt: null },
      include: {
        intents: {
          include: {
            household: { select: { id: true, householdName: true } },
          },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createGift(eventId: string, dto: CreateGiftDto) {
    const count = await this.prisma.giftItem.count({ where: { eventId, deletedAt: null } });
    return this.prisma.giftItem.create({
      data: {
        eventId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        imageUrl: dto.imageUrl?.trim() || null,
        category: dto.category?.trim() || 'Custom',
        targetAmount: dto.targetAmount !== undefined ? new Prisma.Decimal(dto.targetAmount) : null,
        currency: dto.currency?.trim() || 'INR',
        externalUrl: dto.externalUrl?.trim() || null,
        isVisible: dto.isVisible ?? true,
        quantity: dto.quantity ?? 1,
        allowMultiplePledges: dto.allowMultiplePledges ?? false,
        sortOrder: count + 1,
      },
    });
  }

  async updateGift(eventId: string, giftId: string, dto: Partial<CreateGiftDto>) {
    const existing = await this.prisma.giftItem.findFirst({
      where: { id: giftId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Gift item not found');

    return this.prisma.giftItem.update({
      where: { id: giftId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl?.trim() || null } : {}),
        ...(dto.category !== undefined ? { category: dto.category?.trim() || 'Custom' } : {}),
        ...(dto.targetAmount !== undefined
          ? { targetAmount: dto.targetAmount !== null ? new Prisma.Decimal(dto.targetAmount) : null }
          : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
        ...(dto.externalUrl !== undefined ? { externalUrl: dto.externalUrl?.trim() || null } : {}),
        ...(dto.isVisible !== undefined ? { isVisible: dto.isVisible } : {}),
        ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
        ...(dto.allowMultiplePledges !== undefined
          ? { allowMultiplePledges: dto.allowMultiplePledges }
          : {}),
      },
    });
  }

  async deleteGift(eventId: string, giftId: string) {
    const existing = await this.prisma.giftItem.findFirst({
      where: { id: giftId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Gift item not found');
    await this.prisma.giftItem.update({
      where: { id: giftId },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }

  async submitGuestGiftIntent(rawToken: string, giftId: string, dto: GuestGiftIntentDto) {
    const tokenHash = hashTokenWithPepper(rawToken, this.pepper);
    const household = await this.prisma.guestHousehold.findUnique({
      where: { tokenHash },
      include: { event: { include: { invitationDesign: true } } },
    });
    return this.executeGiftIntent(household, giftId, dto);
  }

  async submitGuestGiftIntentBySlug(
    eventSlug: string,
    guestSlug: string,
    giftId: string,
    dto: GuestGiftIntentDto,
  ) {
    const household = await this.prisma.guestHousehold.findFirst({
      where: {
        inviteSlug: guestSlug,
        deletedAt: null,
        event: { slug: eventSlug, deletedAt: null },
      },
      include: { event: { include: { invitationDesign: true } } },
    });
    return this.executeGiftIntent(household, giftId, dto);
  }

  private async executeGiftIntent(
    household: {
      id: string;
      eventId: string;
      deletedAt: Date | null;
      tokenRevokedAt: Date | null;
      tokenExpiresAt: Date | null;
      event: {
        deletedAt: Date | null;
        status: EventStatus;
        invitationDesign: { isPublished: boolean } | null;
      };
    } | null,
    giftId: string,
    dto: GuestGiftIntentDto,
  ) {

    if (!household || household.deletedAt) throw new NotFoundException('Invitation not found');
    if (household.tokenRevokedAt) throw new GoneException('Invitation link has been revoked');
    if (household.tokenExpiresAt && household.tokenExpiresAt < new Date()) {
      throw new GoneException('Invitation link has expired');
    }
    if (
      household.event.deletedAt ||
      household.event.status !== EventStatus.PUBLISHED ||
      !household.event.invitationDesign?.isPublished
    ) {
      throw new NotFoundException('Event invitation is not published');
    }

    return this.prisma.$transaction(async (tx) => {
      // Lock the gift item row to prevent concurrent double-reservation race conditions
      const locked = await tx.$queryRaw<Array<{ id: string; quantity: number; allowMultiplePledges: boolean }>>`
        SELECT id, quantity, "allowMultiplePledges"
        FROM "GiftItem"
        WHERE id = ${giftId}::uuid AND "eventId" = ${household.eventId}::uuid AND "deletedAt" IS NULL AND "isVisible" = true
        FOR UPDATE
      `;

      if (!locked || locked.length === 0) {
        throw new NotFoundException('Gift item not found');
      }

      const gift = locked[0];
      const existingIntents = await tx.giftIntent.findMany({
        where: { giftItemId: giftId },
      });

      const existingMine = existingIntents.find((i) => i.householdId === household.id);
      const otherActiveClaims = existingIntents.filter(
        (i) =>
          i.householdId !== household.id &&
          (i.intentType === GiftIntentType.RESERVED || i.intentType === GiftIntentType.PLEDGED),
      ).length;

      if (
        (dto.intentType === GiftIntentType.RESERVED || dto.intentType === GiftIntentType.PLEDGED) &&
        !gift.allowMultiplePledges &&
        otherActiveClaims >= gift.quantity
      ) {
        throw new ConflictException('This gift has already been reserved by another guest');
      }

      if (dto.pledgeAmount !== undefined && dto.pledgeAmount < 0) {
        throw new BadRequestException('Pledge amount cannot be negative');
      }

      const intent = existingMine
        ? await tx.giftIntent.update({
            where: { id: existingMine.id },
            data: {
              intentType: dto.intentType,
              pledgeAmount:
                dto.pledgeAmount !== undefined ? new Prisma.Decimal(dto.pledgeAmount) : null,
              note: dto.note?.trim() || null,
            },
          })
        : await tx.giftIntent.create({
            data: {
              giftItemId: giftId,
              householdId: household.id,
              intentType: dto.intentType,
              pledgeAmount:
                dto.pledgeAmount !== undefined ? new Prisma.Decimal(dto.pledgeAmount) : null,
              note: dto.note?.trim() || null,
            },
          });

      return {
        id: intent.id,
        giftItemId: intent.giftItemId,
        intentType: intent.intentType,
        pledgeAmount: intent.pledgeAmount ? Number(intent.pledgeAmount) : null,
      };
    });
  }
}

@ApiTags('Gift Wishlist')
@Controller('events/:eventId/gifts')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class HostGiftsController {
  constructor(private readonly giftsService: GiftsService) {}

  @Get()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_WISHLIST)
  @ApiOperation({ summary: 'List gift wishlist items and reservations' })
  list(@Param('eventId') eventId: string) {
    return this.giftsService.listHostGifts(eventId);
  }

  @Post()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_WISHLIST)
  @ApiOperation({ summary: 'Add a gift wishlist item' })
  create(@Param('eventId') eventId: string, @Body() dto: CreateGiftDto) {
    return this.giftsService.createGift(eventId, dto);
  }

  @Patch(':giftId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_WISHLIST)
  @ApiOperation({ summary: 'Update a gift wishlist item' })
  update(
    @Param('eventId') eventId: string,
    @Param('giftId') giftId: string,
    @Body() dto: Partial<CreateGiftDto>,
  ) {
    return this.giftsService.updateGift(eventId, giftId, dto);
  }

  @Delete(':giftId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_WISHLIST)
  @ApiOperation({ summary: 'Delete a gift wishlist item' })
  remove(@Param('eventId') eventId: string, @Param('giftId') giftId: string) {
    return this.giftsService.deleteGift(eventId, giftId);
  }
}

@ApiTags('Public Guest Wishlist')
@Controller('public')
export class PublicGiftsController {
  constructor(private readonly giftsService: GiftsService) {}

  @Post('invite/:token/gifts/:giftId/intent')
  @ApiOperation({ summary: 'Reserve, pledge, or express interest in a gift (no payment)' })
  intent(
    @Param('token') token: string,
    @Param('giftId') giftId: string,
    @Body() dto: GuestGiftIntentDto,
  ) {
    return this.giftsService.submitGuestGiftIntent(token, giftId, dto);
  }

  @Post('event/:slug/guest/:guestSlug/gifts/:giftId/intent')
  @ApiOperation({ summary: 'Reserve, pledge, or express interest in a gift via branded guest URL' })
  intentBySlug(
    @Param('slug') slug: string,
    @Param('guestSlug') guestSlug: string,
    @Param('giftId') giftId: string,
    @Body() dto: GuestGiftIntentDto,
  ) {
    return this.giftsService.submitGuestGiftIntentBySlug(slug, guestSlug, giftId, dto);
  }
}

@Module({
  controllers: [HostGiftsController, PublicGiftsController],
  providers: [GiftsService],
})
export class GiftsModule {}
