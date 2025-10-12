import { Type } from 'class-transformer';
import { IsObject, ValidateNested, IsNotEmptyObject } from 'class-validator';
import { AboutUsTranslationInputDto } from './about-us-translation-input.dto';

export class CreateAboutUsDto {
  @IsObject()
  @ValidateNested()
  @Type(() => AboutUsTranslationInputDto)
  @IsNotEmptyObject()
  translations: { [languageCode: string]: AboutUsTranslationInputDto };
}
