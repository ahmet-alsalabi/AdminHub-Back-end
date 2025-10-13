import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { CommunicationRequestModule } from './modules/communication-requests/communication-requests.module';
import { AboutUsModule } from './modules/about-us/about-us.module';
import { CoInformationModule } from './modules/co-information/co-information.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ProductsModule } from './modules/products/products.module';
import { ProductImagesModule } from './modules/product-images/product-images.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { TranslationsModule } from './modules/Translations/translations.module';
@Module({
  imports: [
     // Load .env file
    ConfigModule.forRoot({
      isGlobal: true, // available everywhere without re-import
    }),

    // Database connection
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        autoLoadEntities:
          configService.get<string>('DB_AUTOLOAD_ENTITIES') === 'true',
        synchronize: configService.get<string>('DB_SYNCHRONIZE') === 'true',
      }),
    }),

    UsersModule,
    AuthModule,
    CommunicationRequestModule,
    AboutUsModule,
    CoInformationModule,
    CategoriesModule,
    ProductsModule,
    ProductImagesModule,
    DashboardModule,
    TranslationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
