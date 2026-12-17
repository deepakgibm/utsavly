import { Body, Controller, Get, Injectable, Module, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Request } from 'express';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

class CreateContactInquiryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  eventType?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message!: string;
}

@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async submit(dto: CreateContactInquiryDto, ipAddress?: string) {
    const created = await this.prisma.contactInquiry.create({
      data: {
        id: crypto.randomUUID(),
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        eventType: dto.eventType?.trim() || null,
        message: dto.message.trim(),
        status: 'NEW',
        ipAddress: ipAddress || null,
      },
    });

    await this.notifications
      .sendEmail({
        to: 'support@hamarautsav.com',
        subject: `New Hamara Utsav Inquiry from ${created.fullName}`,
        text: `Name: ${created.fullName}\nEmail: ${created.email}\nEvent Type: ${created.eventType || 'General'}\n\n${created.message}`,
        templateKey: 'contact_inquiry',
      })
      .catch(() => {});

    return {
      id: created.id,
      status: created.status,
      createdAt: created.createdAt,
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
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit a public contact inquiry' })
  submit(@Body() dto: CreateContactInquiryDto, @Req() req: Request) {
    return this.contactService.submit(dto, req.ip);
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
