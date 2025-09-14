import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsArray, ValidateNested, IsBoolean, IsNumber } from 'class-validator';
// Resimler için ayrı bir DTO oluşturmak en iyi pratiktir.
class ProductImageDto {
    @IsString()
    @IsNotEmpty()
    image_url: string;

    @IsString()
    @IsOptional()
    alt_text: string;
}


export class CreateProductDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    description: string;

    @IsNotEmpty()
    stock_quantity: number;

    @IsNotEmpty()
    is_active: boolean;

    @IsNotEmpty()
    category_id: number;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ProductImageDto)
    @IsOptional()
    images?: ProductImageDto[];
}
