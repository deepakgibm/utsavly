import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventTypeSlug } from '@prisma/client';
import { STANDARD_THEME_SLUG } from '@utsavly/shared';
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

  getInvitationThemes(_category?: EventTypeSlug) {
    return this.prisma.invitationTheme.findMany({
      where: {
        slug: STANDARD_THEME_SLUG,
        isActive: true,
      },
      orderBy: [{ name: 'asc' }],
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
