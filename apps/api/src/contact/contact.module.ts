import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  LEAD_CUSTOMER_TYPE_VALUES,
  LEAD_TYPE_VALUES,
  LeadCustomerTypeValue,
  LeadTypeValue,
} from '@utsavly/shared';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Request } from 'express';
import * as crypto from 'crypto';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

export class CreateContactInquiryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  companyName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  eventType?: string;

  @IsString()
  @IsOptional()
  @MaxLength(64)
  eventDate?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message!: string;

  @IsOptional()
  @IsIn([...LEAD_TYPE_VALUES])
  leadType?: LeadTypeValue;

  @IsOptional()
  @IsIn([...LEAD_CUSTOMER_TYPE_VALUES])
  customerType?: LeadCustomerTypeValue;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  leadSource?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  sourcePath?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  utmSource?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  utmMedium?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  utmCampaign?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  utmContent?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  utmTerm?: string;

  @IsBoolean()
  @IsOptional()
  marketingConsent?: boolean;

  /** Honeypot anti-spam field — legitimate clients leave blank */
  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;
}

@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async submit(dto: CreateContactInquiryDto, ipAddress?: string) {
    // Honeypot bot guard: silently accept without saving spam or triggering mail
    if (dto.website && dto.website.trim().length > 0) {
      return {
        id: 'accepted',
        status: 'NEW',
        leadStatus: 'NEW',
        deduplicated: false,
        ignored: true,
        createdAt: new Date(),
      };
    }

    const normalizedEmail = dto.email.trim().toLowerCase();
    const leadType = dto.leadType || 'GENERAL';
    const customerType = dto.customerType || 'INDIVIDUAL';

    let parsedEventDate: Date | null = null;
    if (dto.eventDate && dto.eventDate.trim()) {
      const candidate = new Date(dto.eventDate.trim());
      if (Number.isNaN(candidate.getTime())) {
        throw new BadRequestException('Invalid eventDate');
      }
      parsedEventDate = candidate;
    }

    const matchedUser = await this.prisma.user.findFirst({
      where: { email: normalizedEmail, deletedAt: null },
      select: {
        id: true,
        upgradeSource: true,
        _count: { select: { ownedEvents: true } },
      },
    });
    const conversionStatus = !matchedUser
      ? 'NOT_CONVERTED'
      : matchedUser.upgradeSource === 'GATEWAY'
        ? 'PAID_CUSTOMER'
        : matchedUser._count.ownedEvents > 0
          ? 'ACTIVE_HOST'
          : 'REGISTERED';

    // Deduplicate identical email + leadType submissions within 24 hours
    const dedupCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existingRecent = await this.prisma.contactInquiry.findFirst({
      where: {
        email: normalizedEmail,
        leadType,
        lastSubmittedAt: { gte: dedupCutoff },
      },
      orderBy: { lastSubmittedAt: 'desc' },
    });

    if (existingRecent) {
      const trimmedIncoming = dto.message.trim();
      const updatedMessage = existingRecent.message.includes(trimmedIncoming)
        ? existingRecent.message
        : `${existingRecent.message}\n\n[Repeat submission]\n${trimmedIncoming}`.slice(0, 4000);

      const merged = await this.prisma.contactInquiry.update({
        where: { id: existingRecent.id },
        data: {
          phone: existingRecent.phone || dto.phone?.trim() || null,
          companyName: existingRecent.companyName || dto.companyName?.trim() || null,
          eventType: existingRecent.eventType || dto.eventType?.trim() || null,
          eventDate: existingRecent.eventDate || parsedEventDate,
          marketingConsent: existingRecent.marketingConsent || Boolean(dto.marketingConsent),
          utmSource: existingRecent.utmSource || dto.utmSource?.trim() || null,
          utmMedium: existingRecent.utmMedium || dto.utmMedium?.trim() || null,
          utmCampaign: existingRecent.utmCampaign || dto.utmCampaign?.trim() || null,
          utmContent: existingRecent.utmContent || dto.utmContent?.trim() || null,
          utmTerm: existingRecent.utmTerm || dto.utmTerm?.trim() || null,
          convertedUserId: existingRecent.convertedUserId || matchedUser?.id || null,
          conversionStatus:
            existingRecent.conversionStatus !== 'NOT_CONVERTED'
              ? existingRecent.conversionStatus
              : conversionStatus,
          message: updatedMessage,
          duplicateCount: { increment: 1 },
          lastSubmittedAt: new Date(),
        },
      });

      return {
        id: merged.id,
        status: merged.status,
        leadStatus: merged.leadStatus,
        deduplicated: true,
        duplicateCount: merged.duplicateCount,
        createdAt: merged.createdAt,
      };
    }

    const created = await this.prisma.contactInquiry.create({
      data: {
        id: crypto.randomUUID(),
        fullName: dto.fullName.trim(),
        email: normalizedEmail,
        phone: dto.phone?.trim() || null,
        companyName: dto.companyName?.trim() || null,
        eventType: dto.eventType?.trim() || null,
        eventDate: parsedEventDate,
        message: dto.message.trim(),
        status: 'NEW',
        leadStatus: 'NEW',
        leadType,
        customerType,
        leadSource: dto.leadSource?.trim() || 'WEBSITE',
        sourcePath: dto.sourcePath?.trim() || null,
        utmSource: dto.utmSource?.trim() || null,
        utmMedium: dto.utmMedium?.trim() || null,
        utmCampaign: dto.utmCampaign?.trim() || null,
        utmContent: dto.utmContent?.trim() || null,
        utmTerm: dto.utmTerm?.trim() || null,
        marketingConsent: Boolean(dto.marketingConsent),
        convertedUserId: matchedUser?.id || null,
        conversionStatus,
        duplicateCount: 1,
        lastSubmittedAt: new Date(),
        ipAddress: ipAddress || null,
      },
    });

    await this.notifications
      .sendEmail({
        to: 'support@hamarautsav.com',
        subject: `New Hamara Utsav ${leadType} from ${created.fullName}`,
        text: `Name: ${created.fullName}\nEmail: ${created.email}\nPhone: ${created.phone || 'N/A'}\nLead Type: ${created.leadType}\nCustomer Type: ${created.customerType}\nEvent Type: ${created.eventType || 'General'}\nUTM Campaign: ${created.utmCampaign || 'Direct'}\n\n${created.message}`,
        templateKey: 'contact_inquiry',
      })
      .catch(() => {});

    return {
      id: created.id,
      status: created.status,
      leadStatus: created.leadStatus,
      deduplicated: false,
      duplicateCount: created.duplicateCount,
      createdAt: created.createdAt,
    };
  }

  async getPublicMarketingConfig() {
    const keys = [
      'marketing.whatsappEnabled',
      'marketing.whatsappNumber',
      'marketing.whatsappDefaultMessage',
      'platform.supportEmail',
    ];
    const rows = await this.prisma.platformSetting.findMany({
      where: { key: { in: keys } },
    });
    const map = new Map<string, unknown>(rows.map((r) => [r.key, r.value]));
    const rawNumber = String(map.get('marketing.whatsappNumber') || '').trim();
    const digitsOnly = rawNumber.replace(/[^\d+]/g, '');

    return {
      whatsappEnabled: Boolean(map.get('marketing.whatsappEnabled')) && Boolean(digitsOnly),
      whatsappNumber: digitsOnly || null,
      whatsappDefaultMessage:
        String(map.get('marketing.whatsappDefaultMessage') || '').trim() ||
        'Hello Hamara Utsav team! I would like assistance planning my celebration.',
      supportEmail:
        String(map.get('platform.supportEmail') || '').trim() || 'support@hamarautsav.com',
    };
  }
}

@ApiTags('Public')
@Controller('public')
export class ContactController {
  constructor(
    private readonly contactService: ContactService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  @Post('contact')
  @Throttle({ default: { limit: 8, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit a public contact inquiry or lead' })
  submit(@Body() dto: CreateContactInquiryDto, @Req() req: Request) {
    return this.contactService.submit(dto, req.ip);
  }

  @Post('leads')
  @Throttle({ default: { limit: 8, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit a structured lead capture form' })
  submitLead(@Body() dto: CreateContactInquiryDto, @Req() req: Request) {
    return this.contactService.submit(dto, req.ip);
  }

  @Get('marketing-config')
  @ApiOperation({ summary: 'Read non-sensitive public business WhatsApp and support settings' })
  getMarketingConfig() {
    return this.contactService.getPublicMarketingConfig();
  }

  @Get('feature-flags')
  @ApiOperation({ summary: 'Read non-sensitive V2 feature flag states' })
  getFeatureFlags() {
    return this.subscriptions.getV2FeatureFlags();
  }
}

@Module({
  controllers: [ContactController],
  providers: [ContactService],
  exports: [ContactService],
})
export class ContactModule {}
