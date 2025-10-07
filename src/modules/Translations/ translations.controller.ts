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
} from '@nestjs/common';
import { TranslationsService } from './translations.service';
import { CreateTranslationDto } from './dto/create-translation.dto';
import { UpdateTranslationDto } from './dto/update-translation.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('translations')
export class TranslationsController {
  constructor(private readonly translationsService: TranslationsService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(@Body() createTranslationDto: CreateTranslationDto) {
    return this.translationsService.create(createTranslationDto);
  }

  @Get()
  findAll() {
    return this.translationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.translationsService.findOne(id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateTranslationDto: UpdateTranslationDto) {
    return this.translationsService.update(id, updateTranslationDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.translationsService.remove(id);
  }

  @Get('group/:group')
  findByGroup(@Param('group') group: string) {
    return this.translationsService.findByGroup(group);
  }

  @Get('language/:languageCode')
  findByLanguageCode(@Param('languageCode') languageCode: string) {
    return this.translationsService.findByLanguageCode(languageCode);
  }

  @Get('group/:group/language/:languageCode')
  findByGroupAndLanguageCode(
    @Param('group') group: string,
    @Param('languageCode') languageCode: string,
  ) {
    return this.translationsService.findByGroupAndLanguageCode(group, languageCode);
  }
}