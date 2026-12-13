import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Logger,
  Module,
  NotFoundException,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Storage } from '@google-cloud/storage';
import { Request, Response } from 'express';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import { memoryStorage } from 'multer';
import { CollaboratorPermission } from '@utsavly/shared';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { isValidUuid } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
]);
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/mp4': '.m4a',
  'audio/ogg': '.ogg',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
};
const VALID_STORAGE_KEY_RE = /^(events\/(?:[0-9a-f-]{36}|user-[0-9a-f-]{36}))\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm|mp3|m4a|ogg|wav)$/i;

function hasValidMediaSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'video/mp4' || mimeType === 'audio/mp4') {
    return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (mimeType === 'video/webm') {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }
  if (mimeType === 'audio/mpeg' || mimeType === 'audio/mp3') {
    const isId3 = buffer.subarray(0, 3).toString('ascii') === 'ID3';
    const isFrameSync = buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
    return isId3 || isFrameSync;
  }
  if (mimeType === 'audio/ogg') {
    return buffer.subarray(0, 4).toString('ascii') === 'OggS';
  }
  if (mimeType === 'audio/wav' || mimeType === 'audio/x-wav') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WAVE'
    );
  }
  return false;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private s3Client: S3Client | null = null;
  private gcsStorage: Storage | null = null;
  private gcsBucketName: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly subscriptions: SubscriptionsService,
  ) {
    const driver = (this.config.get<string>('STORAGE_DRIVER') || 'local').toLowerCase();
    const endpoint = this.config.get<string>('S3_ENDPOINT');
    const accessKeyId = this.config.get<string>('S3_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('S3_SECRET_ACCESS_KEY');

    if (driver === 'gcs') {
      const bucketName = this.config.get<string>('GCS_BUCKET_NAME');
      if (!bucketName) {
        throw new Error('GCS_BUCKET_NAME is required when STORAGE_DRIVER=gcs');
      }
      // Uses Application Default Credentials / attached Cloud Run service account (no key files)
      this.gcsStorage = new Storage();
      this.gcsBucketName = bucketName;
    } else if (driver === 's3' && accessKeyId && secretAccessKey) {
      this.s3Client = new S3Client({
        region: this.config.get<string>('S3_REGION') || 'auto',
        endpoint: endpoint || undefined,
        forcePathStyle: Boolean(endpoint),
        credentials: { accessKeyId, secretAccessKey },
      });
    }
  }

  get storageDriver(): string {
    return (this.config.get<string>('STORAGE_DRIVER') || 'local').toLowerCase();
  }

  async uploadImage(
    user: AuthUser,
    file: Express.Multer.File,
    eventId?: string,
    purpose = 'general',
  ) {
    if (!file) {
      throw new BadRequestException('Media file is required');
    }
    const isImage = ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype);
    const isVideo = ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype);
    const isAudio = ALLOWED_AUDIO_MIME_TYPES.has(file.mimetype);
    if (!isImage && !isVideo && !isAudio) {
      throw new BadRequestException(
        'Only JPEG, PNG, WebP images, MP4/WebM clips, and MP3/M4A/OGG/WAV audio are permitted',
      );
    }
    const maxBytes = isVideo
      ? Number(this.config.get<string>('UPLOAD_VIDEO_MAX_BYTES') || 15 * 1024 * 1024)
      : isAudio
        ? Number(this.config.get<string>('UPLOAD_AUDIO_MAX_BYTES') || 10 * 1024 * 1024)
        : Number(this.config.get<string>('UPLOAD_MAX_BYTES') || 5 * 1024 * 1024);
    if (file.size > maxBytes) {
      throw new BadRequestException(
        `File exceeds maximum size of ${Math.round(maxBytes / 1024 / 1024)} MB`,
      );
    }
    if (!hasValidMediaSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('Invalid or corrupted media file content');
    }

    if (eventId) {
      if (!isValidUuid(eventId)) {
        throw new BadRequestException('Invalid eventId format');
      }
      const event = await this.prisma.event.findFirst({
        where: { id: eventId, deletedAt: null },
        include: { members: { where: { userId: user.id, inviteStatus: 'ACCEPTED' } } },
      });
      if (!event) {
        throw new BadRequestException('Invalid event reference');
      }
      const isOwner = event.ownerId === user.id;
      const member = event.members[0];
      const allowedMediaPerms: string[] = [
        CollaboratorPermission.MANAGE_INVITATION,
        CollaboratorPermission.MANAGE_FUNCTIONS,
        CollaboratorPermission.MANAGE_WISHLIST,
      ];
      const hasPerm =
        isOwner ||
        (member && member.permissions.some((p) => allowedMediaPerms.includes(p)));
      if (!hasPerm) {
        throw new BadRequestException('You do not have permission to upload media for this event');
      }
    }

    await this.subscriptions.assertCanUploadMedia(user.id, file.size, eventId);

    const ext = MIME_TO_EXT[file.mimetype];
    const key = `events/${eventId || 'user-' + user.id}/${crypto.randomUUID()}${ext}`;
    let publicUrl = '';

    if (this.gcsStorage && this.gcsBucketName) {
      const bucket = this.gcsStorage.bucket(this.gcsBucketName);
      await bucket.file(key).save(file.buffer, {
        contentType: file.mimetype,
        resumable: false,
        metadata: {
          cacheControl: 'private, max-age=3600',
          metadata: {
            uploadedBy: user.id,
            purpose: String(purpose).slice(0, 64),
          },
        },
      });
      // Private bucket: served via validated app proxy route (/uploads/*), never public bucket URL
      publicUrl = `/uploads/${key}`;
    } else if (this.s3Client) {
      const bucket = this.config.get<string>('S3_BUCKET') || 'utsavly-media';
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
      const base = this.config.get<string>('S3_PUBLIC_URL') || this.config.get<string>('S3_ENDPOINT');
      publicUrl = `${base?.replace(/\/$/, '')}/${bucket}/${key}`;
    } else {
      const uploadRoot = path.resolve(process.cwd(), 'uploads');
      const fullPath = path.join(uploadRoot, key);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, file.buffer);
      publicUrl = `/uploads/${key}`;
    }

    return this.prisma.mediaAsset.create({
      data: {
        userId: user.id,
        eventId: eventId || null,
        fileName: path.basename(file.originalname).slice(0, 120),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey: key,
        publicUrl,
        purpose,
      },
    });
  }

  async getSignedUrlForAsset(assetId: string, user: AuthUser) {
    if (!isValidUuid(assetId)) {
      throw new BadRequestException('Invalid asset id');
    }
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id: assetId, deletedAt: null },
      include: {
        event: {
          include: {
            members: { where: { userId: user.id, inviteStatus: 'ACCEPTED' } },
          },
        },
      },
    });
    if (!asset) {
      throw new NotFoundException('Media asset not found');
    }
    const authorized =
      asset.userId === user.id ||
      asset.event?.ownerId === user.id ||
      Boolean(asset.event?.members?.length);
    if (!authorized) {
      throw new ForbiddenException('You do not have access to this media asset');
    }

    if (this.gcsStorage && this.gcsBucketName) {
      const [url] = await this.gcsStorage
        .bucket(this.gcsBucketName)
        .file(asset.storageKey)
        .getSignedUrl({
          version: 'v4',
          action: 'read',
          expires: Date.now() + 15 * 60 * 1000,
        });
      return { url, expiresInSeconds: 900 };
    }

    return { url: asset.publicUrl, expiresInSeconds: null };
  }

  async serveGcsUpload(req: Request, res: Response) {
    if (!this.gcsStorage || !this.gcsBucketName) {
      res.status(404).json({ message: 'Media not found' });
      return;
    }

    const storageKey = decodeURIComponent(req.path.replace(/^\/uploads\//, ''));
    if (!VALID_STORAGE_KEY_RE.test(storageKey) || storageKey.includes('..')) {
      res.status(400).json({ message: 'Invalid media key' });
      return;
    }

    const asset = await this.prisma.mediaAsset.findFirst({
      where: { storageKey, deletedAt: null },
      select: { mimeType: true, purpose: true, eventId: true },
    });
    if (!asset || asset.purpose === 'private') {
      res.status(404).json({ message: 'Media not found' });
      return;
    }

    const file = this.gcsStorage.bucket(this.gcsBucketName).file(storageKey);
    const [exists] = await file.exists();
    if (!exists) {
      res.status(404).json({ message: 'Media not found' });
      return;
    }

    res.setHeader('Content-Type', asset.mimeType || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');

    file
      .createReadStream()
      .on('error', (err) => {
        this.logger.warn(`GCS read stream error for ${storageKey}: ${err.message}`);
        if (!res.headersSent) {
          res.status(500).json({ message: 'Failed to read media asset' });
        }
      })
      .pipe(res);
  }
}

@ApiTags('Media')
@Controller('media')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload and validate an image asset' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 16 * 1024 * 1024 },
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Body('eventId') eventId?: string,
    @Body('purpose') purpose?: string,
  ) {
    return this.mediaService.uploadImage(user, file, eventId, purpose);
  }

  @Get(':id/signed-url')
  @ApiOperation({ summary: 'Generate a temporary signed read URL for an authorized media asset' })
  getSignedUrl(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.mediaService.getSignedUrlForAsset(id, user);
  }
}

@Module({
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
