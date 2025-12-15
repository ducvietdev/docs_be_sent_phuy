import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { JwtAuthGuard } from './auth/passport/jwt-auth.guard';
import { RolesGuard } from './guard/roles.guard';
import { PermissionsGuard } from './guard/permissions.guard';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './module/users/users.module';
import { RolesModule } from './module/roles/roles.module';
import { PermissionsModule } from './module/permissions/permissions.module';
import { BlacklistModule } from './log/blacklist/blacklist.module';

import { CronCleanBlacklistService } from './log/blacklist/cron-clean-blacklist.service';
import { DataSource } from 'typeorm';
import { DocumentsModule } from './module/documents/documents.module';
import { DocumentTypesModule } from './module/document-types/document-types.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // ⚙️ Kết nối MySQL qua TypeORM
    TypeOrmModule.forRoot({
      type: process.env.DB_TYPE! as 'mysql',
      host: process.env.DB_HOST!,
      port: parseInt(process.env.DB_PORT!, 10),
      username: process.env.DB_USERNAME!,
      password: process.env.DB_PASSWORD!,
      database: process.env.DB_NAME!,
      autoLoadEntities: true,
      synchronize: true, // ❗khuyên dùng false khi production
    }),

    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 6000, // Thời gian tính toán (giây)
          limit: 10, // Giới hạn số request
        },
      ],
    }),

    ScheduleModule.forRoot(),

    // Các module ứng dụng
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    BlacklistModule,

    // Modules mới - độc lập
    DocumentsModule,
    DocumentTypesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    CronCleanBlacklistService,

    // 🛡️ Global Guards thứ tự: JwtAuth → Roles → Permissions → Throttling
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {
  constructor(private dataSource: DataSource) {
    // Kết nối TypeORM khi khởi tạo AppModule
    this.dataSource
      .initialize()
      .then(() => console.log('✅ Database connection established'))
      .catch((error) => console.error('❌ Database connection error:', error));
  }
}
