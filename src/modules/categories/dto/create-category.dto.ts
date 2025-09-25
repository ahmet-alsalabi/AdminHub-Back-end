import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { CreateProductDto } from '../../products/dto/create-product.dto';

export class CreateCategoryDto {
    @IsString()
    @IsNotEmpty()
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

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductDto)
    @IsOptional()
    products?: CreateProductDto[];
}
