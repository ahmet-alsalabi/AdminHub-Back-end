import { IsString, IsNotEmpty } from 'class-validator';

export class AboutUsTranslationInputDto {
  @IsString()
  @IsNotEmpty()
  about_us: string;

  @IsString()
  @IsNotEmpty()
  vision: string;

  @IsString()
  @IsNotEmpty()
  mission: string;
}
