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
  BadRequestException,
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
  @UseInterceptors(
    FileInterceptor('image_url', {
      storage: diskStorage({
        destination: './uploads/category',
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
    }),
  )


  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: CreateCategoryDto,
  ) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }
    let bodyPriority = parseInt(body.priority as any, 10);
    if (isNaN(bodyPriority)) {
      bodyPriority = 0;
    }
    const createCategoryDto: CreateCategoryDto = {
      alt_text: body.alt_text,
      translations: JSON.parse(body.translations as any),
      image_url: `/uploads/category/${file.filename}`,
      name: '',
      description: '',
      priority: bodyPriority,
    };
    return this.categoriesService.create(createCategoryDto);
  }

  @Get()
  findAll(@Query('lang') lang: string) {
    return this.categoriesService.findAll(lang);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Query('lang') lang: string) {
    return this.categoriesService.findOne(+id, lang);
  }

  @Get(':id/products')
  findProducts(@Param('id') id: string) {
    return this.categoriesService.findProductsByCategoryId(+id);
  }

  @Patch(':id')
  @UseInterceptors(
    FileInterceptor('image_url', {
      storage: diskStorage({
        destination: './uploads/category',
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
    }),
  )

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: UpdateCategoryDto,
  ) {
    const updateCategoryDto: UpdateCategoryDto = {};

    if (file) {
      updateCategoryDto.image_url = `/uploads/category/${file.filename}`;
    }

    updateCategoryDto.priority = parseInt(body.priority as any, 10);
    if (isNaN(updateCategoryDto.priority)) {
      updateCategoryDto.priority = 0;
    }
    if (body.alt_text) {
      updateCategoryDto.alt_text = body.alt_text;
    }

    if (body.translations) {
      try {
        updateCategoryDto.translations = JSON.parse(body.translations as any);
      } catch (e) {
        throw new BadRequestException(
          'Invalid translations format. Must be a valid JSON string.',
        );
      }
    }
    return this.categoriesService.update(+id, updateCategoryDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(+id);
  }
}
