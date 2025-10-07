import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './entities/product.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { Category } from '../categories/entities/category.entity';
import { Translation } from '../Translations/entities/translation.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category, ProductImage, Translation]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule { }
