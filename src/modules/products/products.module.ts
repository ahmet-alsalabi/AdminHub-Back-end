import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './entities/product.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { Category } from '../categories/entities/category.entity';
import { Translation } from '../Translations/entities/translation.entity';
import { TranslationHelperModule } from 'src/common/helpers/translation-helper/translation-helper.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category, ProductImage, Translation]),
    TranslationHelperModule,
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
