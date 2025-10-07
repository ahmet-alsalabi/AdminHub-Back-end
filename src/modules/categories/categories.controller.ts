import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthGuard } from '@nestjs/passport';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) { }

  @Post()
  @UseInterceptors(FileInterceptor('image_url', {
    storage: diskStorage({
      destination: './uploads/category',
      filename: (req, file, callback) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
      },
    }),
  }))
  
  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() createCategoryDto: CreateCategoryDto) {

    createCategoryDto.image_url = `/uploads/category/${file.filename}`;
    return this.categoriesService.create(createCategoryDto);
  }

  @Get()
  findAll(@Query('lang') lang: string) { // <-- DEĞİŞTİ
    return this.categoriesService.findAll(lang);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Query('lang') lang: string // <-- DEĞİŞTİ
  ) {
    return this.categoriesService.findOne(+id, lang);
  }

  @Get(':id/products')
  findProducts(@Param('id') id: string) {
    return this.categoriesService.findProductsByCategoryId(+id);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('image_url', {
    storage: diskStorage({
      destination: './uploads/category',
      filename: (req, file, callback) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
      },
    }),
  }))

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(@Param('id') id: string, @UploadedFile() file: Express.Multer.File,
    @Body() updateCategoryDto: UpdateCategoryDto) {
    if (file) {
      updateCategoryDto.image_url = `/uploads/category/${file.filename}`;
    }
    return this.categoriesService.update(+id, updateCategoryDto);
  }
  
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(+id);
  }
}
