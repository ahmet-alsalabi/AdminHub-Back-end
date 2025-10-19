import { Type } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  IsObject,
  IsNotEmptyObject,
} from 'class-validator';
import { CreateProductImageDto } from 'src/modules/product-images/dto/create-product-image.dto';
import { TranslationInputDto } from 'src/modules/Translations/dto/translationInput.dto';

export class CreateProductDto {
    @IsString()
    @IsOptional()
    name: string;

    @IsString()
    @IsOptional()
    description: string;

    @IsNotEmpty()
    stock_quantity: number;

    @IsNotEmpty()
    priority: number;

    @IsNotEmpty()
    is_active: boolean;

    @IsNotEmpty()
    is_featured: boolean;

    @IsNotEmpty()
    category_id: number;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductImageDto)
    @IsOptional()
    images?: CreateProductImageDto[];

    @IsObject()
    @ValidateNested()
    @Type(() => TranslationInputDto)
    @IsNotEmptyObject()
  translations: { [languageCode: string]: TranslationInputDto };
}
