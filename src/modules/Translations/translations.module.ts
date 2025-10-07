
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TranslationsService } from './translations.service';
import { Translation } from './entities/translation.entity';
import { TranslationsController } from './ translations.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Translation])],
  controllers: [TranslationsController],
  providers: [TranslationsService],
  exports: [TranslationsService], // Bu servisi başka modüllerde kullanmak istersen
})
export class TranslationsModule {}