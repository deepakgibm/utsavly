import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  CreateSaveTheDateDto,
  DuplicateSaveTheDateDto,
  MatchSaveTheDateRsvpDto,
  PublishSaveTheDateDto,
  SaveTheDateTemplateQueryDto,
  SubmitSaveTheDateRsvpDto,
  TrackSaveTheDateMetricDto,
  UpdateSaveTheDateDto,
} from './dto/save-the-date.dto';
import { SaveTheDateService } from './save-the-date.service';

@ApiTags('save-the-date')
@Controller('save-the-date')
export class SaveTheDateController {
  constructor(private readonly service: SaveTheDateService) {}

  @Get('status')
  @ApiOperation({ summary: 'Check whether the Save the Date feature flag is enabled' })
  status() {
    return this.service.getFeatureStatus();
  }

  @Get('templates')
  @ApiOperation({ summary: 'List active Save the Date templates with optional catalogue filtering' })
  listTemplates(@Query() query: SaveTheDateTemplateQueryDto) {
    return this.service.listTemplates(query);
  }

  @Get('catalogue')
  @ApiOperation({ summary: 'Browse the Save the Date template catalogue with facets and pagination' })
  browseCatalogue(@Query() query: SaveTheDateTemplateQueryDto) {
    return this.service.browseCatalogue(query);
  }

  @Get('public/:slug')
  @ApiOperation({ summary: 'View a published Save the Date card publicly (optional household token)' })
  getPublic(
    @Param('slug') slug: string,
    @Query('t') token?: string,
    @Query('invite') guestSlug?: string,
  ) {
    return this.service.getPublicBySlug(slug, token, guestSlug);
  }

  @Post('public/:slug/track')
  @ApiOperation({ summary: 'Track anonymous Save the Date view or share event' })
  trackPublicMetric(@Param('slug') slug: string, @Body() dto: TrackSaveTheDateMetricDto) {
    return this.service.trackPublicMetric(slug, dto);
  }

  @Post('public/:slug/rsvp')
  @ApiOperation({ summary: 'Submit early Save the Date RSVP without login (SAVE_THE_DATE stage)' })
  submitPublicRsvp(@Param('slug') slug: string, @Body() dto: SubmitSaveTheDateRsvpDto) {
    return this.service.submitPublicRsvp(slug, dto);
  }

  @Post('upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Upload custom background, floral illustration, or audio for Save the Date' })
  upload(@CurrentUser() user: AuthUser, @UploadedFile() file: Express.Multer.File) {
    return this.service.uploadMedia(user, file);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a new independent Save the Date draft' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateSaveTheDateDto) {
    return this.service.create(user, dto);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List all Save the Date cards owned by the current user' })
  list(@CurrentUser() user: AuthUser) {
    return this.service.listForUser(user);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get a single Save the Date card owned by the current user' })
  getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.getById(user, id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update a Save the Date card owned by the current user' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateSaveTheDateDto,
  ) {
    return this.service.update(user, id, dto);
  }

  @Post(':id/publish')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Publish a Save the Date card and generate its unique public URL' })
  publish(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: PublishSaveTheDateDto,
  ) {
    return this.service.publish(user, id, dto);
  }

  @Post(':id/unpublish')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Revert a published Save the Date card back to draft' })
  unpublish(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.unpublish(user, id);
  }

  @Post(':id/duplicate')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Duplicate an existing Save the Date card or create a family variant' })
  duplicate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: DuplicateSaveTheDateDto,
  ) {
    return this.service.duplicate(user, id, dto);
  }

  @Get(':id/share-households')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List existing event households with personalized Save the Date links and RSVP status' })
  shareHouseholds(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.getShareHouseholds(user, id);
  }

  @Get(':id/analytics')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get Save the Date analytics, response rates, and early RSVP responses' })
  analytics(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('familySide') familySide?: string,
    @Query('guestGroup') guestGroup?: string,
    @Query('responseStatus') responseStatus?: string,
    @Query('search') search?: string,
  ) {
    return this.service.getAnalyticsAndRsvps(user, id, {
      familySide,
      guestGroup,
      responseStatus,
      search,
    });
  }

  @Get(':id/analytics/export')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="save-the-date-early-rsvps.csv"')
  @ApiOperation({ summary: 'Export Save the Date early RSVP responses as CSV' })
  exportAnalyticsCsv(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('familySide') familySide?: string,
    @Query('guestGroup') guestGroup?: string,
    @Query('responseStatus') responseStatus?: string,
    @Query('search') search?: string,
  ) {
    return this.service.exportAnalyticsCsv(user, id, {
      familySide,
      guestGroup,
      responseStatus,
      search,
    });
  }

  @Post(':id/rsvps/:rsvpId/match')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Match/merge a generic public Save the Date RSVP to a guest household or dismiss' })
  matchRsvp(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('rsvpId') rsvpId: string,
    @Body() dto: MatchSaveTheDateRsvpDto,
  ) {
    return this.service.matchOrDismissPublicRsvp(user, id, rsvpId, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Soft-delete a Save the Date card without affecting any Event or Invitation' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.remove(user, id);
  }
}
