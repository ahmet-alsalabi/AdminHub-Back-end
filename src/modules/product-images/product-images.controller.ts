import { Controller, Get, Post, Body, Param, Delete, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProductImagesService } from './product-images.service';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('product-images')
export class ProductImagesController {
  constructor(private readonly productImagesService: ProductImagesService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image_url', {
  storage: diskStorage({
    destination: './uploads', // مجلد حفظ الملفات
    filename: (req, file, callback) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = extname(file.originalname); // لاحقة الملف
      callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    },
  }),
}))
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body() createProductImageDto: CreateProductImageDto) {

    createProductImageDto.image_url = `/uploads/${file.filename}`;
    return this.productImagesService.create(createProductImageDto);
  }

  @Get()
  findAll() {
    return this.productImagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productImagesService.findOne(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productImagesService.remove(+id);
  }
}
