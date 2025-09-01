import { PartialType } from '@nestjs/mapped-types';
import { CreateCommunicationRequestDto } from './create-communication-request.dto';

export class UpdateCommunicationRequestDto extends PartialType(CreateCommunicationRequestDto) {}
