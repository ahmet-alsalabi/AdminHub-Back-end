import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsArray, ValidateNested, IsBoolean, IsNumber } from 'class-validator';
import  {CreateProductImageDto} from '../../product-images/dto/create-product-image.dto';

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
    is_featured: boolean;

    @IsNotEmpty()
    category_id: number;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductImageDto)
    @IsOptional()
    images?: CreateProductImageDto[];
}
