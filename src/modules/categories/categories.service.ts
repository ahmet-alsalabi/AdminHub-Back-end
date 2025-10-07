import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';
import * as fs from 'fs';
import { join } from 'path';
import { Translation } from '../Translations/entities/translation.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    @InjectRepository(Translation) // <-- YENİ
    private readonly translationRepository: Repository<Translation>,
    private readonly dataSource: DataSource, // <-- YENİ

  ) { }

  async findById(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) throw new NotFoundException(Messages.CATEGORY_NOT_FOUND);
    return category;
  }

  async findProductsByCategoryId(categoryId: number): Promise<{ statusCode: number; message: string; data: Product[] }> {
    const category = await this.categoryRepository.findOneBy({ id: categoryId });
    if (!category) throw new NotFoundException(Messages.CATEGORY_NOT_FOUND);

    const products = await this.productRepository.find({
      where: { category: { id: categoryId } },
      relations: ['images', 'category'],
      order: { id: 'ASC' },
    });

    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  async create(
    createCategoryDto: CreateCategoryDto,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { name, description, products, ...categoryData } = createCategoryDto;

      const categoryEntity = queryRunner.manager.create(Category, {
        ...categoryData,
        name,
        description,
      });
      const savedCategory = await queryRunner.manager.save(categoryEntity);

      const defaultLanguage = 'en';
      const translationsToCreate: Translation[] = [];

      if (name) {
        translationsToCreate.push(queryRunner.manager.create(Translation, {
          key: `category_name_${savedCategory.id}`,
          group: 'category',
          value: name,
          languageCode: defaultLanguage,
        }));
      }
      if (description) {
        translationsToCreate.push(queryRunner.manager.create(Translation, {
          key: `category_description_${savedCategory.id}`,
          group: 'category',
          value: description,
          languageCode: defaultLanguage,
        }));
      }

      if (translationsToCreate.length > 0) {
        await queryRunner.manager.save(translationsToCreate);
      }

      await queryRunner.commitTransaction();

      const finalCategory = await this.findById(savedCategory.id);
      return formatResponse(
        HttpStatus.CREATED,
        Messages.CATEGORY_CREATED,
        finalCategory,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(
    lang?: string,
  ): Promise<{ statusCode: number; message: string; data: Category[] }> {
    const categories = await this.categoryRepository
      .createQueryBuilder('category')
      .loadRelationCountAndMap('category.productsCount', 'category.products')
      .orderBy('category.id', 'ASC')
      .getMany();
      
    if (lang) {
      await this.applyTranslations(categories, lang);
    } else {
      await this.applyAllTranslations(categories);
    }
    return formatResponse(
      HttpStatus.OK,
      Messages.CATEGORIES_RETRIEVED,
      categories,
    );
  }

  async findOne(
    id: number,
    lang?: string,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
    }
    if (lang) {
      await this.applyTranslations([category], lang);
    } else {
      await this.applyAllTranslations([category]);
    }
    return formatResponse(HttpStatus.OK, Messages.CATEGORY_RETRIEVED, category);
  }

  async update(
    id: number,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
    }
    if (updateCategoryDto.image_url && category.image_url) {
      const oldPath = join(process.cwd(), category.image_url);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }
    // Ignore any products present in the DTO
    const { products, ...categoryData } = updateCategoryDto;
    const updatedCategory = await this.categoryRepository.save({
      ...category,
      ...categoryData,
    });
    return formatResponse(
      HttpStatus.OK,
      Messages.CATEGORY_UPDATED,
      updatedCategory,
    );
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['products', 'products.images'],
    });
    if (!category) {
      throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
    }
    if (category.image_url) {
      const imagePath = join(process.cwd(), category.image_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    for (const product of category.products) {
      if (product.images?.length) {
        for (const img of product.images) {
          if (img.image_url) {
            const imgPath = join(process.cwd(), img.image_url);
            if (fs.existsSync(imgPath)) {
              fs.unlinkSync(imgPath);
            }
          }
          await this.productImageRepository.delete(img.id);
        }
      }
    }
    for (const product of category.products) {
      const result = await this.productRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
      }
      // delete related translations for the product if any
      await this.translationRepository.delete({
        key: In([
          `product_name_${product.id}`,
          `product_description_${product.id}`,
        ]),
        group: 'product',
      });
    }
    const result = await this.categoryRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
    }
    // delete related translations for the category if any
    await this.translationRepository.delete({
      key: In([`category_name_${id}`, `category_description_${id}`]),
      group: 'category',
    });
    return formatResponse(HttpStatus.OK, Messages.CATEGORY_DELETED, null);
  }

  async getTotalCategories(): Promise<number> {
    return await this.categoryRepository.count();
  }

  // Helpers for translations
  private async applyTranslations(
    categories: Category[],
    languageCode: string,
  ): Promise<void> {
    if (!categories || categories.length === 0) return;
    const keysToFetch = categories.flatMap((c) => [
      `category_name_${c.id}`,
      `category_description_${c.id}`,
    ]);
    const translations = await this.translationRepository.find({
      where: { key: In(keysToFetch), languageCode, group: 'category' },
    });
    const translationsMap = new Map(translations.map(t => [t.key, t.value]));
    for (const category of categories) {
      category.name = translationsMap.get(`category_name_${category.id}`) || category.name;
      category.description =
        translationsMap.get(`category_description_${category.id}`) ||
        category.description;
    }
  }
  
  private async applyAllTranslations(categories: Category[]): Promise<void> {
    if (!categories || categories.length === 0) return;
    const keysToFetch = categories.flatMap((c) => [
      `category_name_${c.id}`,
      `category_description_${c.id}`,
    ]);
    const allTranslations = await this.translationRepository.find({
      where: { key: In(keysToFetch), group: 'category' },
    });
    const categoriesMap = new Map(categories.map(c => [c.id, c]));
    for (const category of categories) {
      category.translations = {};
    }

    for (const t of allTranslations) {
      const [, type, idStr] = t.key.split('_');
      const id = parseInt(idStr, 10);
      const category = categoriesMap.get(id);
      if (category) {
        if (!category.translations[t.languageCode]) {
          category.translations[t.languageCode] = {};
        }
        category.translations[t.languageCode][type] = t.value;
      }
    }
  }
}
