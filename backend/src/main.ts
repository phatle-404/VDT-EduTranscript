import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { PrismaClientExceptionFilter } from './common/filters/prisma-client-exception.filter';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  const isDev = configService.get<string>('NODE_ENV') !== 'production';

  // Helmet middleware for secure HTTP headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: [`'self'`],
          styleSrc: [`'self'`, `'unsafe-inline'`],
          imgSrc: [`'self'`, 'data:', 'res.cloudinary.com'],
          // unsafe-eval + unsafe-inline chỉ cho dev (Swagger UI cần)
          scriptSrc: isDev
            ? [`'self'`, `'unsafe-inline'`, `'unsafe-eval'`]
            : [`'self'`],
        },
      },
    }),
  );

  // Set global API prefix
  const apiStr = configService.get<string>('API_STR') ?? '/api/v1';
  app.setGlobalPrefix(apiStr);

  // Cookie parser — cần thiết để đọc HttpOnly cookie từ request
  app.use(cookieParser());

  // CORS — cho phép frontend gửi cookie cross-origin
  const corsOrigins = configService.get<string>('BACKEND_CORS_ORIGINS');
  const originOption = corsOrigins
    ? corsOrigins.split(',').map((o) => o.trim())
    : 'http://localhost:5173';

  app.enableCors({
    origin: originOption,
    credentials: true, // Bắt buộc để cookie được gửi kèm request
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition'],
  });

  // Validation pipe toàn cục — áp dụng class-validator cho tất cả DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Loại bỏ field không khai báo trong DTO
      forbidNonWhitelisted: true,
      transform: true, // Tự động transform type (string → number, v.v.)
    }),
  );

  // Đăng ký Prisma Client Exception Filter toàn cục
  app.useGlobalFilters(new PrismaClientExceptionFilter());

  // Swagger setup — eager init, không block startup đáng kể
  if (isDev) {
    const config = new DocumentBuilder()
      .setTitle('VDT-EduTranscript API')
      .setDescription('Tài liệu mô tả API cho hệ thống VDT-EduTranscript')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('access_token')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = configService.get<number>('PORT') ?? 3000;
  await app.listen(port);
}
void bootstrap();
