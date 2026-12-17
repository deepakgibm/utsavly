import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventTypeSlug } from '@prisma/client';
import { RAM_MANDIR_THEME_META, STANDARD_THEME_SLUG, V2_FEATURE_FLAG_KEYS } from '@utsavly/shared';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

@Injectable()
export class TemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  getEventTemplates() {
    return this.prisma.eventTemplate.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getInvitationThemes(_category?: EventTypeSlug) {
    const decoupled = await this.subscriptions.isFeatureEnabled(
      V2_FEATURE_FLAG_KEYS.CULTURAL_DECOUPLING,
    );
    const items = await this.prisma.invitationTheme.findMany({
      where: {
        isActive: true,
        ...(decoupled
          ? {}
          : { slug: { in: [RAM_MANDIR_THEME_META.slug, STANDARD_THEME_SLUG] } }),
      },
      orderBy: [{ name: 'asc' }],
    });
    return items.sort((a, b) => {
      if (a.slug === RAM_MANDIR_THEME_META.slug) return -1;
      if (b.slug === RAM_MANDIR_THEME_META.slug) return 1;
      return a.name.localeCompare(b.name);
    });
  }

  getPlanConfigs() {
    return this.subscriptions.getLegacyPlanConfigsWithPricing();
  }
}

@ApiTags('Templates & Themes')
@Controller('templates')
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get('events')
  @ApiOperation({ summary: 'List active event type templates' })
  listEventTemplates() {
    return this.templatesService.getEventTemplates();
  }

  @Get('themes')
  @ApiOperation({ summary: 'List active invitation themes' })
  listThemes(@Query('category') category?: EventTypeSlug) {
    return this.templatesService.getInvitationThemes(category);
  }

  @Get('plans')
  @ApiOperation({ summary: 'List configurable subscription tiers (informational)' })
  listPlans() {
    return this.templatesService.getPlanConfigs();
  }
}

@Module({
  controllers: [TemplatesController],
  providers: [TemplatesService],
  exports: [TemplatesService],
})
export class TemplatesModule {}
