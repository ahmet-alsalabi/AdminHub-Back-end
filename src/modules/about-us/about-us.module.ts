// src/about-us/about-us.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AboutUsService } from './about-us.service';
import { AboutUsController } from './about-us.controller';
import { AboutUs } from './entities/about-us.entity';
import { Translation } from '../Translations/entities/translation.entity';
import { TranslationHelperModule } from 'src/common/helpers/translation-helper/translation-helper.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AboutUs, Translation]),
    TranslationHelperModule,
  ],
  controllers: [AboutUsController],
  providers: [AboutUsService],
  exports: [AboutUsService],
})
export class AboutUsModule {}