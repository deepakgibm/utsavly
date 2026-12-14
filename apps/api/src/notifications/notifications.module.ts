import { Injectable, Logger, Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel, NotificationStatus } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

export interface SendEmailInput {
  eventId?: string;
  householdId?: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  templateKey: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const provider = this.config.get<string>('EMAIL_PROVIDER') || 'console';
    const host = this.config.get<string>('SMTP_HOST');
    if (provider === 'smtp' && host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.config.get<string>('SMTP_PORT') || 587),
        secure: Number(this.config.get<string>('SMTP_PORT') || 587) === 465,
        auth: this.config.get<string>('SMTP_USER')
          ? {
              user: this.config.get<string>('SMTP_USER'),
              pass: this.config.get<string>('SMTP_PASS'),
            }
          : undefined,
      });
    }
  }

  async sendEmail(input: SendEmailInput) {
    const from = this.config.get<string>('EMAIL_FROM') || 'Hamara Utsav <noreply@hamarautsav.com>';
    const provider = this.transporter ? 'smtp' : 'console';

    let status: NotificationStatus = NotificationStatus.NOT_CONFIGURED;
    let providerRef: string | null = null;
    let errorMessage: string | null = null;
    let sentAt: Date | null = null;

    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from,
          to: input.to,
          subject: input.subject,
          text: input.text,
          html: input.html,
        });
        status = NotificationStatus.SENT;
        providerRef = info.messageId || null;
        sentAt = new Date();
      } catch (err) {
        status = NotificationStatus.FAILED;
        errorMessage = err instanceof Error ? err.message : 'SMTP delivery failed';
      }
    } else {
      // Honest status: email provider is console/dev-only, never fake external delivery
      this.logger.log(`[Email Console Preview] To=${input.to} Subject="${input.subject}"`);
      status = NotificationStatus.NOT_CONFIGURED;
    }

    return this.prisma.notification.create({
      data: {
        eventId: input.eventId,
        householdId: input.householdId,
        channel: NotificationChannel.EMAIL,
        templateKey: input.templateKey,
        recipient: input.to,
        subject: input.subject,
        bodyPreview: input.text.slice(0, 500),
        status,
        provider,
        providerRef,
        errorMessage,
        sentAt,
      },
    });
  }

  async getWhatsAppCapability() {
    const provider = this.config.get<string>('WHATSAPP_PROVIDER') || 'none';
    const configured =
      provider === 'cloud_api' &&
      Boolean(this.config.get<string>('WHATSAPP_API_TOKEN')) &&
      Boolean(this.config.get<string>('WHATSAPP_PHONE_NUMBER_ID'));

    return {
      provider,
      configured,
      mode: configured ? 'api' : 'manual_deep_link',
    };
  }
}

@Global()
@Module({
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
