import {
  Body,
  Controller,
  Delete,
  Get,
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
  PublishSaveTheDateDto,
  SaveTheDateTemplateQueryDto,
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
  @ApiOperation({ summary: 'View a published Save the Date card publicly (no auth required)' })
  getPublic(@Param('slug') slug: string) {
    return this.service.getPublicBySlug(slug);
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

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Soft-delete a Save the Date card without affecting any Event or Invitation' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.remove(user, id);
  }
}
