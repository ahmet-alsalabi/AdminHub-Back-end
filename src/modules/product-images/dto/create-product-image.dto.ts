import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateProductImageDto {

    @IsNotEmpty()
    product_id: number;

    @IsString()
    @IsOptional()
    image_url: string;

    @IsString()
    @IsOptional()
    alt_text: string;

    @IsString()
    @IsOptional()
    is_main?: boolean; 
}
