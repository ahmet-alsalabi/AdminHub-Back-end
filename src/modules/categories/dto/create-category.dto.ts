import { Type } from 'class-transformer';
import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNotEmptyObject,
  IsObject,
  IsNotEmpty,
} from 'class-validator';
import { CreateProductDto } from 'src/modules/products/dto/create-product.dto';
import { TranslationInputDto } from 'src/modules/Translations/dto/translationInput.dto';

export class CreateCategoryDto {
  @IsString()
  @IsOptional()
  name: string;

  @IsString()
  @IsOptional()
  description: string;

  @IsString()
  @IsOptional()
  image_url: string;

  @IsString()
  @IsOptional()
  alt_text: string;

  @IsNotEmpty()
  priority: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductDto)
  @IsOptional()
  products?: CreateProductDto[];

  @IsObject()
  @ValidateNested()
  @Type(() => TranslationInputDto)
  @IsNotEmptyObject()
  translations: { [languageCode: string]: TranslationInputDto };
}
