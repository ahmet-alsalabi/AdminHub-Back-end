import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TranslationHelperService } from './translation-helper.service';
import { Translation } from 'src/modules/Translations/entities/translation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Translation])],
  providers: [TranslationHelperService],
  exports: [TranslationHelperService],
})
export class TranslationHelperModule {}
