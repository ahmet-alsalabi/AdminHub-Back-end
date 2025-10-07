import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }

  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Get()
  findAll(@Query('lang') lang: string) {
    return this.productsService.findAll(lang);
  }

  @Get('active')
  findActive(@Query('lang') lang: string) {
    return this.productsService.findActive(lang);
  }

  @Get('featured')
  findFeatured(@Query('lang') lang: string) {
    return this.productsService.findFeatured(lang);
  }


 @Get(':id')
  findOne(@Param('id') id: string, @Query('lang') lang: string) {
    return this.productsService.findOne(+id, lang);
  }

  @Get(':id/images')
  findImages(@Param('id') id: string) {
    return this.productsService.findImagesByProductId(+id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(+id, updateProductDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(+id);
  }
}
