import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { CoInformationService } from './co-information.service';
import { CreateCoInformationDto } from './dto/create-co-information.dto';
import { UpdateCoInformationDto } from './dto/update-co-information.dto';

@Controller('co-information')
export class CoInformationController {
  constructor(private readonly coInformationService: CoInformationService) {}

  @Post()
  create(@Body() createCoInformationDto: CreateCoInformationDto) {
    return this.coInformationService.create(createCoInformationDto);
  }

  @Get()
  findAll() {
    return this.coInformationService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coInformationService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateCoInformationDto: UpdateCoInformationDto) {
    return this.coInformationService.update(id, updateCoInformationDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coInformationService.remove(id);
  }
}
