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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventVendorStatus, Prisma } from '@prisma/client';
import { CollaboratorPermission } from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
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

  async list(eventId: string, functionId?: string) {
    const items = await this.prisma.eventVendor.findMany({
      where: {
        eventId,
        deletedAt: null,
        ...(functionId ? { eventFunctionId: functionId } : {}),
      },
      include: {
        eventFunction: { select: { id: true, title: true } },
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
    const created = await this.prisma.eventVendor.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        eventFunctionId: dto.eventFunctionId || null,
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
      },
      include: { eventFunction: { select: { id: true, title: true } } },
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
      include: { eventFunction: { select: { id: true, title: true } } },
    });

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
