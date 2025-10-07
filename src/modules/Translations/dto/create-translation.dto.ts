
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateTranslationDto {
    @IsString()
    @IsNotEmpty()
    key: string;

    @IsString()
    @IsNotEmpty()
    group: string;

    @IsString()
    @IsNotEmpty()
    value: string;

    @IsString()
    @IsNotEmpty()
    languageCode: string;
}