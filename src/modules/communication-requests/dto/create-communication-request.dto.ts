import { IsString, IsOptional, IsEnum } from 'class-validator';
import { RequestStatus } from '../entities/communication-request.entity';

export class CreateCommunicationRequestDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsEnum(RequestStatus, {
    message: 'الحالة يجب أن تكون: pending أو in_progress أو completed',
  })
  @IsOptional()
  status?: RequestStatus;
}
