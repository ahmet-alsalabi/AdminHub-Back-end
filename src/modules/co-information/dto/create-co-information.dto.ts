import {
  IsString,
  IsOptional,
  IsObject,
  ValidateNested,
  IsNotEmptyObject,
} from 'class-validator';
import { CoInformationTranslationInputDto } from './co-information-translation-input.dto';
import { Type } from 'class-transformer';

export class CreateCoInformationDto {
  @IsString()
  @IsOptional()
  phone: string;

  @IsString()
  @IsOptional()
  address: string;

  @IsString()
  @IsOptional()
  email: string;

  @IsString()
  @IsOptional()
  tikTok: string;

  @IsString()
  @IsOptional()
  instagram: string;

  @IsString()
  @IsOptional()
  facebook: string;

  @IsString()
  @IsOptional()
  youtube: string;

  @IsString()
  @IsOptional()
  twitter: string;

  @IsObject()
  @ValidateNested()
  @Type(() => CoInformationTranslationInputDto)
  @IsNotEmptyObject()
  translations: { [languageCode: string]: CoInformationTranslationInputDto };
}
