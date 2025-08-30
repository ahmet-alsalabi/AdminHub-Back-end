import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationRequest } from './entities/communication-request.entity';
import { CommunicationRequestService } from './communication-requests.service';
import { CommunicationRequestController } from './communication-requests.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CommunicationRequest])],
  controllers: [CommunicationRequestController],
  providers: [CommunicationRequestService],
  exports: [CommunicationRequestService],
})
export class CommunicationRequestModule {}
