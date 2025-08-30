import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { CommunicationRequestService } from './communication-requests.service';
import { CreateCommunicationRequestDto } from './dto/create-communication-request.dto';
import { UpdateCommunicationRequestDto } from './dto/update-communication-request.dto';

@Controller('communication-request')
export class CommunicationRequestController {
  constructor(private readonly communicationRequestService: CommunicationRequestService) {}

  @Post()
  create(@Body() createDto: CreateCommunicationRequestDto) {
    return this.communicationRequestService.create(createDto);
  }

  @Get()
  findAll() {
    return this.communicationRequestService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.communicationRequestService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() updateDto: UpdateCommunicationRequestDto) {
    return this.communicationRequestService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.communicationRequestService.remove(id);
  }
}
