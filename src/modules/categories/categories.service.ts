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
import { TranslationHelperService } from 'src/common/helpers/translation-helper/translation-helper.service';

@Injectable()
export class CategoriesService {
  private readonly TRANSLATABLE_FIELDS = ['name', 'description'];
  private readonly GROUP_NAME = 'category';
  private readonly PRODUCT_GROUP_NAME = 'product';
  private readonly DEFAULT_LANGUAGE = 'en';
  
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    @InjectRepository(Translation)
    private readonly translationRepository: Repository<Translation>,
    private readonly dataSource: DataSource,
    private readonly translationHelper: TranslationHelperService,
  ) {}

  ///Summary: Find category by ID or throw NotFoundException
  ///Params: id - ID of the category to retrieve
  ///Returns: The found category entity
  async findById(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) throw new NotFoundException(Messages.CATEGORY_NOT_FOUND);
    await this.translationHelper.applyAllTranslations(
      [category],
      this.GROUP_NAME,
      this.TRANSLATABLE_FIELDS,
    );
    return category;
  }

  /// Summary: Find products by category ID
  /// Params: categoryId - ID of the category whose products to retrieve
  /// Returns: Formatted response with status, message, and list of products
  async findProductsByCategoryId(
    categoryId: number,
  ): Promise<{ statusCode: number; message: string; data: Product[] }> {
    const category = await this.categoryRepository.findOneBy({
      id: categoryId,
    });
    if (!category) throw new NotFoundException(Messages.CATEGORY_NOT_FOUND);

    const products = await this.productRepository.find({
      where: { category: { id: categoryId } },
      relations: ['images', 'category'],
      order: { id: 'ASC' },
    });
    await this.translationHelper.applyAllTranslations(
      products,
      this.PRODUCT_GROUP_NAME,
      this.TRANSLATABLE_FIELDS,
    );
    await this.translationHelper.applyAllTranslations(
      [category],
      this.GROUP_NAME,
      this.TRANSLATABLE_FIELDS,
    );
    products.forEach((p) => (p.category = category));
    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  ///Summary: Create a new category with translations in a transaction
  // 1. Determine default language and get data for main table
  // 2. Create and save the category
  // 3. Loop through all translations, create and save them
  // 4. Commit the transaction
  // 5. Return the created category
  async create(
    createCategoryDto: CreateCategoryDto,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Exclude "products" from categoryData so we don't pass CreateProductDto[] into Category
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { translations, products, ...categoryData } = createCategoryDto;

      // 1. VARSAYILAN DİLİ BELİRLE VE ANA TABLO İÇİN VERİYİ AL
      const defaultLanguage = this.DEFAULT_LANGUAGE; // Config'den alınmalı
      const defaultTranslation =
        translations[defaultLanguage] || Object.values(translations)[0];

      if (!defaultTranslation) {
        throw new Error('At least one language translation must be provided.');
      }

      // 2. CREATE AND SAVE THE CATEGORY
      // We write the name/description of the default language as a fallback to the main table.
      // E.g., if defaultLanguage is 'en', we use English values here.
      const categoryEntity = queryRunner.manager.create(Category, {
        ...categoryData,
        name: defaultTranslation.name,
        description: defaultTranslation.description,
      });
      const savedCategory = await queryRunner.manager.save(categoryEntity);

      // 3. Create and save all translations
      const translationsToCreate: Translation[] = [];
      for (const langCode in translations) {
        const translationData = translations[langCode];

        translationsToCreate.push(
          queryRunner.manager.create(Translation, {
            key: `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${savedCategory.id}`,
            group: this.GROUP_NAME,
            value: translationData.name,
            languageCode: langCode,
          }),
        );

        if (translationData.description) {
          translationsToCreate.push(
            queryRunner.manager.create(Translation, {
              key: `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${savedCategory.id}`,
              group: this.GROUP_NAME,
              value: translationData.description,
              languageCode: langCode,
            }),
          );
        }
      }

      if (translationsToCreate.length > 0) {
        await queryRunner.manager.save(translationsToCreate);
      }

      await queryRunner.commitTransaction();

      const finalCategory = await this.findById(savedCategory.id);
      await this.translationHelper.applyAllTranslations(
        [finalCategory],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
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

  async update(
    id: number,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    // wr should be done in a transaction because we are updating multiple tables (category and translations)
    // and we want to ensure data integrity in case of an error occurs during the process
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const category = await queryRunner.manager.findOneBy(Category, { id });
      if (!category) {
        throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
      }

      // TODO: We keep the existing image deletion logic
      if (updateCategoryDto.image_url && category.image_url) {
        const oldPath = join(process.cwd(), category.image_url);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      const { translations } = updateCategoryDto;

      // queryRunner.manager.merge(Category, category, categoryData);

      if (translations) {
        const defaultLanguage = this.DEFAULT_LANGUAGE;
        const defaultTranslation =
          translations[defaultLanguage] || Object.values(translations)[0];

        if (defaultTranslation?.name) {
          category.name = defaultTranslation.name;
        }
        if (defaultTranslation?.description) {
          category.description = defaultTranslation.description;
        }
      }

      await queryRunner.manager.save(category);

      // i want to use TRANSLATABLE_FIELDS here but i need to loop through them
      // and create translations for each field if it exists in the dto
      if (translations) {
        // const existingTranslations = await queryRunner.manager.find(
        //   Translation,
        //   {
        //     where: [
        //       { key: `category_name_${id}`, group: 'category' },
        //       { key: `category_description_${id}`, group: 'category' },
        //     ],
        //   },
        // );
        const existingTranslations = await queryRunner.manager.find(
          Translation,
          {
            where: {
              key: In(
                this.TRANSLATABLE_FIELDS.flatMap(
                  (field) => `${this.GROUP_NAME}_${field}_${id}`,
                ),
              ),
              group: this.GROUP_NAME,
            },
          },
        );

        const translationsMap = new Map<string, Translation>();
        existingTranslations.forEach((t) =>
          translationsMap.set(`${t.key}-${t.languageCode}`, t),
        );

        const translationsToSave: Translation[] = [];

        for (const langCode in translations) {
          const translationData = translations[langCode];

          if (translationData.name) {
            // const nameKey = `category_name_${id}`;
            // i want to use TRANSLATABLE_FIELDS here and GROUP_NAME
            const nameKey = `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${id}`;
            let nameTranslation = translationsMap.get(`${nameKey}-${langCode}`);
            if (nameTranslation) {
              nameTranslation.value = translationData.name;
            } else {
              nameTranslation = queryRunner.manager.create(Translation, {
                key: nameKey,
                group: this.GROUP_NAME,
                value: translationData.name,
                languageCode: langCode,
              });
            }
            translationsToSave.push(nameTranslation);
          }

          if (translationData.description) {
            const descriptionKey = `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${id}`;
            let descTranslation = translationsMap.get(
              `${descriptionKey}-${langCode}`,
            );
            if (descTranslation) {
              descTranslation.value = translationData.description;
            } else {
              descTranslation = queryRunner.manager.create(Translation, {
                key: descriptionKey,
                group: this.GROUP_NAME,
                value: translationData.description,
                languageCode: langCode,
              });
            }
            translationsToSave.push(descTranslation);
          }
        }

        if (translationsToSave.length > 0) {
          await queryRunner.manager.save(translationsToSave);
        }
      }

      await queryRunner.commitTransaction();

      const finalCategory = await this.findById(id);
      await this.translationHelper.applyAllTranslations(
        [finalCategory],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
      return formatResponse(
        HttpStatus.OK,
        Messages.CATEGORY_UPDATED,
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
      await this.translationHelper.applyTranslations(
        categories,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        categories,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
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
      await this.translationHelper.applyTranslations(
        [category],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        [category],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.CATEGORY_RETRIEVED, category);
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
          `${this.PRODUCT_GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${product.id}`,
          `${this.PRODUCT_GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${product.id}`,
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
      key: In([
        `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${id}`,
        `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${id}`,
      ]),
      group: 'category',
    });
    return formatResponse(HttpStatus.OK, Messages.CATEGORY_DELETED, null);
  }

  async getTotalCategories(): Promise<number> {
    return await this.categoryRepository.count();
  }
}
