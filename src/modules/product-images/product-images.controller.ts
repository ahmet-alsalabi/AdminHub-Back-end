import { Controller, Get, Post, Body, Param, Patch, Delete, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProductImagesService } from './product-images.service';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('product-images')
export class ProductImagesController {
  constructor(private readonly productImagesService: ProductImagesService) { }

  @Post()
  @UseInterceptors(FileInterceptor('image_url', {
    storage: diskStorage({
      destination: './uploads/product',
      filename: (req, file, callback) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
      },
    }),
  }))
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body() createProductImageDto: CreateProductImageDto) {

    createProductImageDto.image_url = `/uploads/product/${file.filename}`;
    if (createProductImageDto.is_main !== undefined) {
      createProductImageDto.is_main =
        createProductImageDto.is_main === true ||
        createProductImageDto.is_main === 'true';
    }
    return this.productImagesService.create(createProductImageDto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productImagesService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateImageDto: { alt_text?: string; is_main?: boolean }
  ) {
    return this.productImagesService.update(+id, updateImageDto);
  }


  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productImagesService.remove(+id);
  }
}
