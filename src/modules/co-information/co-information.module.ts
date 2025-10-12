// src/co-information/co-information.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoInformationService } from './co-information.service';
import { CoInformationController } from './co-information.controller';
import { CoInformation } from './entities/co-information.entity';
import { Translation } from '../Translations/entities/translation.entity';
import { TranslationHelperModule } from 'src/common/helpers/translation-helper/translation-helper.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CoInformation, Translation]),
    TranslationHelperModule,
  ],
  controllers: [CoInformationController],
  providers: [CoInformationService],
})
export class CoInformationModule {}