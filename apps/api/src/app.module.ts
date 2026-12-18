import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AiAssistantModule } from './ai/ai-assistant.module';
import { AutomationModule } from './automation/automation.module';
import { SuperAdminModule } from './super-admin/super-admin.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { BudgetModule } from './budget/budget.module';
import { CollaboratorsModule } from './collaborators/collaborators.module';
import { ContactModule } from './contact/contact.module';
import { EventsModule } from './events/events.module';
import { FunctionsModule } from './functions/functions.module';
import { GiftsModule } from './gifts/gifts.module';
import { HouseholdsModule } from './households/households.module';
import { InvitationsModule } from './invitations/invitations.module';
import { MarketplaceModule } from './marketplace/marketplace.module';
import { MediaModule } from './media/media.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { PlanningModule } from './planning/planning.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { ReportsModule } from './reports/reports.module';
import { RsvpModule } from './rsvp/rsvp.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { TemplatesModule } from './templates/templates.module';
import { UsersModule } from './users/users.module';
import { VendorsModule } from './vendors/vendors.module';
import { VenuesModule } from './venues/venues.module';

@Controller('health')
class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', service: 'utsavly-api', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get<string>('THROTTLE_TTL_SECONDS') || 60) * 1000,
          limit: Number(config.get<string>('THROTTLE_LIMIT') || 120),
        },
      ],
    }),
    PrismaModule,
    AuditModule,
    SubscriptionsModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    TemplatesModule,
    EventsModule,
    OrganizationsModule,
    FunctionsModule,
    VenuesModule,
    InvitationsModule,
    HouseholdsModule,
    RsvpModule,
    PlanningModule,
    GiftsModule,
    AnnouncementsModule,
    MediaModule,
    CollaboratorsModule,
    VendorsModule,
    MarketplaceModule,
    BudgetModule,
    AutomationModule,
    AiAssistantModule,
    ContactModule,
    ReportsModule,
    AdminModule,
    SuperAdminModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
