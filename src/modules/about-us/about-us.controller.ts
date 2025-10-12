import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { AboutUsService } from './about-us.service';
import { CreateAboutUsDto } from './dto/create-about-us.dto';
import { UpdateAboutUsDto } from './dto/update-about-us.dto';

@Controller('about-us')
export class AboutUsController {
  constructor(private readonly aboutUsService: AboutUsService) {}

  @Post()
  create(@Body() createAboutUsDto: CreateAboutUsDto) {
    return this.aboutUsService.create(createAboutUsDto);
  }

  @Get()
  findAll(@Query('lang') lang: string) {
    return this.aboutUsService.findAll(lang);
  }

  @Get(':id')
  findOne(@Param('id') id: number, @Query('lang') lang: string) {
    return this.aboutUsService.findOne(id, lang);
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() dto: UpdateAboutUsDto) {
    return this.aboutUsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.aboutUsService.remove(id);
  }
}
