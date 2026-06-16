import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { PrismaModule } from './prisma/prisma.module';

import { CONTROLLERS } from './controllers/index.controller';
import { SERVICES } from './services/index.service';
import { REPOSITORIES } from './repositories/index.repository';

import { AuthGuard } from './common/guards/auth.guard';

@Module({
  imports: [
    // Đọc biến môi trường toàn cục từ .env
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ??
            '8h') as unknown as number,
        },
      }),
    }),
  ],
  controllers: [AppController, ...CONTROLLERS],
  providers: [
    AppService,
    ...SERVICES,
    ...REPOSITORIES,
    // Đăng ký AuthGuard làm global guard — áp dụng cho tất cả routes
    // Dùng @Public() để bỏ qua guard cho các route công khai
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class AppModule {}
