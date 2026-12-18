import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventVendorStatus, Prisma } from '@prisma/client';
import { CollaboratorPermission } from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import * as crypto from 'crypto';
import { AuditService } from '../audit/audit.service';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

class CreateEventVendorDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  vendorName!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category!: string;

  @IsUUID()
  @IsOptional()
  eventFunctionId?: string | null;

  @IsArray()
  @IsUUID('all', { each: true })
  @IsOptional()
  functionIds?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(120)
  contactPerson?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsEnum(EventVendorStatus)
  @IsOptional()
  status?: EventVendorStatus;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  quotedAmount?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  agreedAmount?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  contractNotes?: string;
}

class UpdateEventVendorDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  vendorName?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsOptional()
  category?: string;

  @IsUUID()
  @IsOptional()
  eventFunctionId?: string | null;

  @IsArray()
  @IsUUID('all', { each: true })
  @IsOptional()
  functionIds?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(120)
  contactPerson?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string | null;

  @IsEmail()
  @IsOptional()
  email?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string | null;

  @IsEnum(EventVendorStatus)
  @IsOptional()
  status?: EventVendorStatus;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  quotedAmount?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  agreedAmount?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  contractNotes?: string | null;
}

class SetVendorFunctionsDto {
  @IsArray()
  @IsUUID('all', { each: true })
  functionIds!: string[];
}

@Injectable()
export class VendorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async assertFunctionInEvent(eventId: string, functionId?: string | null) {
    if (!functionId) return;
    const fn = await this.prisma.eventFunction.findFirst({
      where: { id: functionId, eventId, deletedAt: null },
      select: { id: true },
    });
    if (!fn) {
      throw new BadRequestException('Selected function does not belong to this event');
    }
  }

  private async assertFunctionsInEvent(eventId: string, functionIds: string[]) {
    const uniq = Array.from(new Set(functionIds.filter(Boolean)));
    if (uniq.length === 0) return [];
    const count = await this.prisma.eventFunction.count({
      where: { id: { in: uniq }, eventId, deletedAt: null },
    });
    if (count !== uniq.length) {
      throw new BadRequestException('All linked functions must belong to this event');
    }
    return uniq;
  }

  async list(eventId: string, functionId?: string) {
    const items = await this.prisma.eventVendor.findMany({
      where: {
        eventId,
        deletedAt: null,
        ...(functionId
          ? {
              OR: [
                { eventFunctionId: functionId },
                { functionLinks: { some: { eventFunctionId: functionId } } },
              ],
            }
          : {}),
      },
      include: {
        eventFunction: { select: { id: true, title: true } },
        functionLinks: {
          include: { eventFunction: { select: { id: true, title: true } } },
        },
        marketplaceProvider: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            verificationStatus: true,
            isSponsored: true,
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
    return {
      items: items.map((v) => ({
        ...v,
        quotedAmount: v.quotedAmount ? Number(v.quotedAmount) : null,
        agreedAmount: v.agreedAmount ? Number(v.agreedAmount) : null,
      })),
      summary: {
        total: items.length,
        confirmed: items.filter((v) => v.status === EventVendorStatus.CONFIRMED).length,
        shortlisted: items.filter((v) => v.status === EventVendorStatus.SHORTLISTED).length,
        quoted: items.filter((v) => v.status === EventVendorStatus.QUOTED).length,
      },
    };
  }

  async create(eventId: string, userId: string, dto: CreateEventVendorDto) {
    await this.assertFunctionInEvent(eventId, dto.eventFunctionId);
    const fnIds = await this.assertFunctionsInEvent(
      eventId,
      dto.functionIds?.length
        ? dto.functionIds
        : dto.eventFunctionId
          ? [dto.eventFunctionId]
          : [],
    );
    const created = await this.prisma.eventVendor.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        eventFunctionId: dto.eventFunctionId || (fnIds.length === 1 ? fnIds[0] : null),
        vendorName: dto.vendorName.trim(),
        category: dto.category.trim(),
        contactPerson: dto.contactPerson?.trim() || null,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim() || null,
        city: dto.city?.trim() || null,
        status: dto.status ?? EventVendorStatus.SHORTLISTED,
        quotedAmount:
          dto.quotedAmount !== undefined && dto.quotedAmount !== null
            ? new Prisma.Decimal(dto.quotedAmount.toFixed(2))
            : null,
        agreedAmount:
          dto.agreedAmount !== undefined && dto.agreedAmount !== null
            ? new Prisma.Decimal(dto.agreedAmount.toFixed(2))
            : null,
        currency: (dto.currency || 'INR').toUpperCase(),
        contractNotes: dto.contractNotes?.trim() || null,
        ...(fnIds.length > 0
          ? {
              functionLinks: {
                create: fnIds.map((fid) => ({
                  id: crypto.randomUUID(),
                  eventId,
                  eventFunctionId: fid,
                })),
              },
            }
          : {}),
      },
      include: {
        eventFunction: { select: { id: true, title: true } },
        functionLinks: { include: { eventFunction: { select: { id: true, title: true } } } },
      },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_VENDOR_CREATED',
      entityType: 'EventVendor',
      entityId: created.id,
      metadata: { category: created.category, status: created.status },
    });

    return {
      ...created,
      quotedAmount: created.quotedAmount ? Number(created.quotedAmount) : null,
      agreedAmount: created.agreedAmount ? Number(created.agreedAmount) : null,
    };
  }

  async update(eventId: string, vendorId: string, userId: string, dto: UpdateEventVendorDto) {
    const existing = await this.prisma.eventVendor.findFirst({
      where: { id: vendorId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Event vendor not found');
    if (dto.eventFunctionId !== undefined) {
      await this.assertFunctionInEvent(eventId, dto.eventFunctionId);
    }

    const updated = await this.prisma.eventVendor.update({
      where: { id: vendorId },
      data: {
        ...(dto.vendorName !== undefined ? { vendorName: dto.vendorName.trim() } : {}),
        ...(dto.category !== undefined ? { category: dto.category.trim() } : {}),
        ...(dto.eventFunctionId !== undefined ? { eventFunctionId: dto.eventFunctionId } : {}),
        ...(dto.contactPerson !== undefined ? { contactPerson: dto.contactPerson?.trim() || null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim() || null } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.quotedAmount !== undefined
          ? {
              quotedAmount:
                dto.quotedAmount !== null ? new Prisma.Decimal(dto.quotedAmount.toFixed(2)) : null,
            }
          : {}),
        ...(dto.agreedAmount !== undefined
          ? {
              agreedAmount:
                dto.agreedAmount !== null ? new Prisma.Decimal(dto.agreedAmount.toFixed(2)) : null,
            }
          : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency.toUpperCase() } : {}),
        ...(dto.contractNotes !== undefined ? { contractNotes: dto.contractNotes?.trim() || null } : {}),
      },
      include: {
        eventFunction: { select: { id: true, title: true } },
        functionLinks: { include: { eventFunction: { select: { id: true, title: true } } } },
      },
    });

    if (dto.functionIds !== undefined) {
      return this.setFunctions(eventId, vendorId, userId, dto.functionIds);
    }

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_VENDOR_UPDATED',
      entityType: 'EventVendor',
      entityId: vendorId,
    });

    return {
      ...updated,
      quotedAmount: updated.quotedAmount ? Number(updated.quotedAmount) : null,
      agreedAmount: updated.agreedAmount ? Number(updated.agreedAmount) : null,
    };
  }

  async setFunctions(eventId: string, vendorId: string, userId: string, functionIds: string[]) {
    const existing = await this.prisma.eventVendor.findFirst({
      where: { id: vendorId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Event vendor not found');
    const uniqIds = await this.assertFunctionsInEvent(eventId, functionIds);

    await this.prisma.$transaction(async (tx) => {
      await tx.eventVendorFunction.deleteMany({ where: { eventId, eventVendorId: vendorId } });
      if (uniqIds.length > 0) {
        await tx.eventVendorFunction.createMany({
          data: uniqIds.map((fid) => ({
            id: crypto.randomUUID(),
            eventId,
            eventVendorId: vendorId,
            eventFunctionId: fid,
          })),
        });
      }
      await tx.eventVendor.update({
        where: { id: vendorId },
        data: { eventFunctionId: uniqIds.length === 1 ? uniqIds[0] : null },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_VENDOR_FUNCTIONS_UPDATED',
      entityType: 'EventVendor',
      entityId: vendorId,
      metadata: { functionIds: uniqIds },
    });

    const refreshed = await this.prisma.eventVendor.findFirst({
      where: { id: vendorId, eventId },
      include: {
        eventFunction: { select: { id: true, title: true } },
        functionLinks: { include: { eventFunction: { select: { id: true, title: true } } } },
      },
    });
    return {
      ...refreshed,
      quotedAmount: refreshed?.quotedAmount ? Number(refreshed.quotedAmount) : null,
      agreedAmount: refreshed?.agreedAmount ? Number(refreshed.agreedAmount) : null,
    };
  }

  async remove(eventId: string, vendorId: string, userId: string) {
    const existing = await this.prisma.eventVendor.findFirst({
      where: { id: vendorId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Event vendor not found');
    await this.prisma.eventVendor.update({
      where: { id: vendorId },
      data: { deletedAt: new Date() },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_VENDOR_DELETED',
      entityType: 'EventVendor',
      entityId: vendorId,
    });
    return { deleted: true };
  }
}

@ApiTags('Event Vendors (Manual)')
@Controller('events/:eventId/vendors')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Get()
  @ApiOperation({ summary: 'List manual event vendors (no vendor accounts required)' })
  list(@Param('eventId') eventId: string, @Query('functionId') functionId?: string) {
    return this.vendorsService.list(eventId, functionId);
  }

  @Post()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Add a manual vendor commitment to an event' })
  create(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateEventVendorDto,
  ) {
    return this.vendorsService.create(eventId, user.id, dto);
  }

  @Patch(':vendorId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Update manual vendor details or status' })
  update(
    @Param('eventId') eventId: string,
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateEventVendorDto,
  ) {
    return this.vendorsService.update(eventId, vendorId, user.id, dto);
  }

  @Put(':vendorId/functions')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Assign a manual vendor across one or more functions (shared services)' })
  setFunctions(
    @Param('eventId') eventId: string,
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SetVendorFunctionsDto,
  ) {
    return this.vendorsService.setFunctions(eventId, vendorId, user.id, dto.functionIds);
  }

  @Delete(':vendorId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Remove manual vendor from an event' })
  remove(
    @Param('eventId') eventId: string,
    @Param('vendorId') vendorId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.vendorsService.remove(eventId, vendorId, user.id);
  }
}

@Module({
  controllers: [VendorsController],
  providers: [VendorsService],
  exports: [VendorsService],
})
export class VendorsModule {}
