import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
  Query,
} from '@nestjs/common';
import { CoInformationService } from './co-information.service';
import { CreateCoInformationDto } from './dto/create-co-information.dto';
import { UpdateCoInformationDto } from './dto/update-co-information.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('co-information')
export class CoInformationController {
  constructor(private readonly coInformationService: CoInformationService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(@Body() createCoInformationDto: CreateCoInformationDto) {
    return this.coInformationService.create(createCoInformationDto);
  }

  @Get()
  findAll(@Query('lang') lang: string) { // <-- Güncellendi
    return this.coInformationService.findAll(lang);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Query('lang') lang: string) {
    return this.coInformationService.findOne(id, lang);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCoInformationDto: UpdateCoInformationDto,
  ) {
    return this.coInformationService.update(id, updateCoInformationDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coInformationService.remove(id);
  }
}
