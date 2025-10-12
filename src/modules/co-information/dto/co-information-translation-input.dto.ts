import { IsString, IsNotEmpty } from 'class-validator';

export class CoInformationTranslationInputDto {
  @IsString()
  @IsNotEmpty()
  address: string;
}
