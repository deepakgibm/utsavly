import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import { Request, Response } from 'express';
import helmet from 'helmet';
import * as path from 'path';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { MediaService } from './media/media.module';

function assertProductionSecrets() {
  if (process.env.NODE_ENV !== 'production') return;
  const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'INVITE_TOKEN_PEPPER'];
  for (const key of required) {
    const val = process.env[key] || '';
    if (
      val.length < 32 ||
      val.includes('change-me') ||
      val.includes('utsavly-dev-')
    ) {
      throw new Error(
        `Security Error: ${key} must be set to a strong >=32 character secret in production`,
      );
    }
  }
}

async function bootstrap() {
  assertProductionSecrets();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });
  app.enableShutdownHooks();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(cookieParser());

  const extraCorsOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

  const allowedOrigins = new Set(
    [
      process.env.APP_URL,
      process.env.PUBLIC_APP_URL,
      ...extraCorsOrigins,
      ...(process.env.NODE_ENV !== 'production'
        ? [
            'http://localhost:3000',
            'http://localhost:3005',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:3005',
          ]
        : []),
    ].filter((v): v is string => Boolean(v)),
  );
  const allowNgrokOrigins =
    process.env.NODE_ENV !== 'production' && process.env.CORS_ALLOW_NGROK !== 'false';
  const ngrokOriginPattern = /^https:\/\/[a-z0-9-]+\.ngrok(-free)?\.(app|dev|io)$/i;

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin) || (allowNgrokOrigins && ngrokOriginPattern.test(origin))) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`), false);
    },
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const mediaService = app.get(MediaService);
  if (mediaService.storageDriver === 'gcs') {
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.get('/uploads/*', (req: Request, res: Response) => {
      void mediaService.serveGcsUpload(req, res);
    });
  } else {
    // Serve validated local uploads (persisted via Docker volume in Stage 1 Compose)
    app.useStaticAssets(path.resolve(process.cwd(), 'uploads'), {
      prefix: '/uploads/',
      setHeaders: (res: Response) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Disposition', 'inline');
      },
    });
  }

  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Hamara Utsav API')
      .setDescription('Hamara Utsav Digital Invitations & Event Management REST API v1')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = Number(process.env.PORT || 4000);
  await app.listen(port, '0.0.0.0');
  console.log(`Hamara Utsav API listening on 0.0.0.0:${port}/api/v1`);
}

bootstrap();
