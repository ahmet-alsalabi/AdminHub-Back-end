import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoInformation } from './entities/co-information.entity';
import { CoInformationService } from './co-information.service';
import { CoInformationController } from './co-information.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CoInformation])],
  controllers: [CoInformationController],
  providers: [CoInformationService],
  exports: [CoInformationService],
})
export class CoInformationModule {}
