
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class TranslationInputDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;
}
