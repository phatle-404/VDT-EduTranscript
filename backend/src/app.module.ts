import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { PrismaModule } from './prisma/prisma.module';

import { CONTROLLERS, ADMIN_CONTROLLERS } from './controllers';
import { SERVICES, ADMIN_SERVICES } from './services';
import { REPOSITORIES, ADMIN_REPOSITORIES } from './repositories';

import { AuthGuard } from './common/guards/auth.guard';
import { CustomThrottlerGuard } from './common/guards/custom-throttler.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    // Rate limiting toàn cục: 100 request / 60 giây
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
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
  controllers: [AppController, ...CONTROLLERS, ...ADMIN_CONTROLLERS],
  providers: [
    AppService,
    ...SERVICES,
    ...REPOSITORIES,
    ...ADMIN_SERVICES,
    ...ADMIN_REPOSITORIES,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    // Đăng ký CustomThrottlerGuard — chạy SAU AuthGuard
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
  ],
})
export class AppModule {}
