import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { Category } from './entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { Translation } from '../Translations/entities/translation.entity';
import { TranslationHelperModule } from 'src/common/helpers/translation-helper/translation-helper.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Category, Product, ProductImage, Translation]),
    TranslationHelperModule,
  ],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
