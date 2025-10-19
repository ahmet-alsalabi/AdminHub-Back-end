import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { In, Repository, DataSource } from 'typeorm';
import { Product } from './entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';
import { Translation } from '../Translations/entities/translation.entity';
import { TranslationHelperService } from 'src/common/helpers/translation-helper/translation-helper.service';

@Injectable()
export class ProductsService {
  private readonly TRANSLATABLE_FIELDS = ['name', 'description'];
  private readonly GROUP_NAME = 'product';
  private readonly CATEGORY_GROUP_NAME = 'category';
  private readonly DEFAULT_LANGUAGE = 'en';

  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    @InjectRepository(Translation)
    private readonly translationRepository: Repository<Translation>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly translationHelper: TranslationHelperService,
  ) { }

  /// Summary: Get a single product by ID
  /// Params: id - ID of the product to retrieve
  /// Returns: The product entity if found
  /// Throws: NotFoundException if the product does not exist
  async findById(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category', 'images'],
    });
    if (!product) throw new NotFoundException('Product not found');

    await this.translationHelper.applyAllTranslations(
      [product],
      this.GROUP_NAME,
      this.TRANSLATABLE_FIELDS,
    );
    //apply translations to category as well
    if (product.category) {
      await this.translationHelper.applyAllTranslations(
        [product.category],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return product;
  }

  /// Summary: Get all images for a specific product
  /// Params: productId - ID of the product to retrieve images for
  /// Returns: Formatted response containing the list of images for the product
  /// Throws: NotFoundException if the product does not exist
  async findImagesByProductId(
    productId: number,
  ): Promise<{ statusCode: number; message: string; data: ProductImage[] }> {
    const product = await this.productRepository.findOneBy({ id: productId });
    if (!product) throw new NotFoundException(Messages.PRODUCT_IMAGE_NOT_FOUND);

    const images = await this.productImageRepository.find({
      where: { product: { id: productId } },
      order: { id: 'ASC' },
    });
    return formatResponse(
      HttpStatus.OK,
      Messages.PRODUCT_IMAGES_RETRIEVED,
      images,
    );
  }

  /// Summary: Create a new product with translations and images
  /// Params: createProductDto - data for the new product including translations and images
  /// Returns: Formatted response containing the created product with all relations
  /// Throws: Error if no translations are provided
  /// Note: This method uses a transaction to ensure data integrity
  async create(
    createProductDto: CreateProductDto,
  ): Promise<{ statusCode: number; message: string; data: Product }> {

    // we should use transaction because we are doing multiple operations
    // 1. determine default language and get data for main table
    // 2. create main product record
    // 3. create translations for all provided languages
    // 4. create product images if any
    // 5. commit transaction
    // 6. return the created product with all relations
    // if any error occurs, rollback transaction and throw error
    // finally release the query runner
    // Note: Make sure to handle the case where no translations are provided
    // by throwing a validation error
    // to ensure at least one language (default) is always present.
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { translations, images, category_id, ...productData } =
        createProductDto;

      // 1. VARSAYILAN DİLİ BELİRLE VE ANA TABLO İÇİN VERİYİ AL
      // ÖNEMLİ: Bu değeri .env gibi bir config dosyasından almalısınız.
      const defaultLanguage = this.DEFAULT_LANGUAGE;
      const defaultTranslation =
        translations[defaultLanguage] || Object.values(translations)[0];

      if (!defaultTranslation) {
        throw new Error('At least one language translation must be provided.');
      }

      const category = await queryRunner.manager.findOneBy(Category, {
        id: category_id,
      });
      if (!category) {
        throw new NotFoundException('Category not found');
      }

      const productEntity = queryRunner.manager.create(Product, {
        name: defaultTranslation.name,
        description: defaultTranslation.description,
        category_id: category.id,
        is_active: productData?.is_active ?? false,
        is_featured: productData?.is_featured ?? false,
        stock_quantity: productData?.stock_quantity ?? 0,
        slug: defaultTranslation.name.toLowerCase().replace(/ /g, '-'),
        priority: productData?.priority ?? 0,
        category: category,
      });
      const savedProduct = await queryRunner.manager.save(productEntity);

      const translationsToCreate: Translation[] = [];
      for (const langCode in translations) {
        const translationData = translations[langCode];

        translationsToCreate.push(
          queryRunner.manager.create(Translation, {
            key: `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${savedProduct.id}`,
            group: 'product',
            value: translationData.name,
            languageCode: langCode,
          }),
        );

        if (translationData.description) {
          translationsToCreate.push(
            queryRunner.manager.create(Translation, {
              key: `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${savedProduct.id}`,
              group: 'product',
              value: translationData.description,
              languageCode: langCode,
            }),
          );
        }
      }

      if (translationsToCreate.length > 0) {
        await queryRunner.manager.save(translationsToCreate);
      }

      if (images && images.length > 0) {
        const productImages = images.map((img) =>
          queryRunner.manager.create(ProductImage, {
            product: savedProduct,
            image_url: img.image_url,
            alt_text: img.alt_text,
            is_main: !!img.is_main,
          }),
        );
        await queryRunner.manager.save(productImages);
      }

      await queryRunner.commitTransaction();

      const finalProduct = await this.findById(savedProduct.id);
      await this.translationHelper.applyAllTranslations(
        [finalProduct],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
      return formatResponse(
        HttpStatus.CREATED,
        Messages.PRODUCT_CREATED,
        finalProduct,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /// Summary: Get all products with optional language translations
  /// Params: lang - optional language code for translations
  /// Returns: Formatted response containing the list of products with translations if lang is provided
  async findAll(lang?: string) {
    const products = await this.productRepository.find({
      relations: ['category', 'images'],
      order: { priority: 'DESC', name: 'ASC' },
    });
    if (lang) {
      await this.translationHelper.applyTranslations(
        products,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
      //apply translations to categories as well
      const categories = products.map((p) => p.category);
      await this.translationHelper.applyTranslations(
        categories,
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        products,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
      //apply translations to categories as well
      const categories = products.map((p) => p.category);
      await this.translationHelper.applyAllTranslations(
        categories,
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  /// Summary: Get all active products with optional language translations
  /// Params: lang - optional language code for translations
  /// Returns: Formatted response containing the list of active products with translations if lang is provided
  async findActive(lang?: string) {
    const products = await this.productRepository.find({
      where: { is_active: true },
      relations: ['category', 'images'],
      order: { priority: 'DESC', name: 'ASC' },
    });
    if (lang) {
      await this.translationHelper.applyTranslations(
        products,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
      //apply translations to categories as well
      const categories = products.map((p) => p.category);
      await this.translationHelper.applyTranslations(
        categories,
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        products,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
      //apply translations to categories as well
      const categories = products.map((p) => p.category);
      await this.translationHelper.applyAllTranslations(
        categories,
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  /// Summary: Get all featured products with optional language translations
  /// Params: lang - optional language code for translations
  /// Returns: Formatted response containing the list of featured products with translations if lang is provided
  async findFeatured(lang?: string) {
    const products = await this.productRepository.find({
      where: { is_featured: true, is_active: true },
      relations: ['category', 'images'],
      order: { priority: 'DESC', name: 'ASC' },
    });
    if (lang) {
      await this.translationHelper.applyTranslations(
        products,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
      //apply translations to categories as well
      const categories = products.map((p) => p.category);
      await this.translationHelper.applyTranslations(
        categories,
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        products,
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
      //apply translations to categories as well
      const categories = products.map((p) => p.category);
      await this.translationHelper.applyAllTranslations(
        categories,
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  /// Summary: Get a single product by ID with optional language translations
  /// Params: productId - ID of the product to retrieve, lang - optional language code for translations
  /// Returns: Formatted response containing the product with translations if lang is provided
  /// Throws: NotFoundException if the product does not exist
  async findOne(productId: number, lang?: string) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
      relations: ['category', 'images'],
    });
    if (!product) {
      throw new NotFoundException(
        `${Messages.PRODUCT_NOT_FOUND} id: ${productId}`,
      );
    }
    if (lang) {
      await this.translationHelper.applyTranslations(
        [product],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
      //apply translations to category as well
      await this.translationHelper.applyTranslations(
        [product.category],
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
        lang,
      );
    } else {
      await this.translationHelper.applyAllTranslations(
        [product],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
      //apply translations to category as well
      await this.translationHelper.applyAllTranslations(
        [product.category],
        this.CATEGORY_GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_RETRIEVED, product);
  }

  ///Summary: Update product and its translations
  ///Params: id - product id, updateProductDto - data to update
  ///Returns: updated product with translations
  ///Throws: NotFoundException if product not found
  ///Note: This method uses a transaction to ensure data integrity
  async update(
    id: number,
    updateProductDto: UpdateProductDto,
  ): Promise<{ statusCode: number; message: string; data: Product }> {
    // we should use transaction because we are doing multiple operations
    // 1. find the product to update along with its current translations
    // 2. update the main product table
    // 3. upsert translations for all provided languages
    // 4. commit transaction
    // 5. return the updated product with all relations
    // if any error occurs, rollback transaction and throw error
    // finally release the query runner
    // Note: Make sure to handle the case where no translations are provided
    // by throwing a validation error
    // to ensure at least one language (default) is always present.
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const product = await queryRunner.manager.findOneBy(Product, { id });
      if (!product) {
        throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
      }

      const { translations, ...productData } = updateProductDto;

      queryRunner.manager.merge(Product, product, productData);

      if (translations) {
        const defaultLanguage = this.DEFAULT_LANGUAGE;
        const defaultTranslation =
          translations[defaultLanguage] || Object.values(translations)[0];

        if (defaultTranslation.name) {
          product.name = defaultTranslation.name;
        }
        if (defaultTranslation.description) {
          product.description = defaultTranslation.description;
        }
      }

      await queryRunner.manager.save(product);

      if (translations) {
        const existingTranslations = await queryRunner.manager.find(
          Translation,
          {
            where: [
              {
                key: `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${id}`,
                group: 'product',
              },
              {
                key: `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${id}`,
                group: 'product',
              },
            ],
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
            const nameKey = `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${id}`;
            let nameTranslation = translationsMap.get(`${nameKey}-${langCode}`);
            if (nameTranslation) {
              nameTranslation.value = translationData.name;
            } else {
              nameTranslation = queryRunner.manager.create(Translation, {
                key: nameKey,
                group: 'product',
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
                group: 'product',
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

      const finalProduct = await this.findById(id);
      await this.translationHelper.applyAllTranslations(
        [finalProduct],
        this.GROUP_NAME,
        this.TRANSLATABLE_FIELDS,
      );

      return formatResponse(
        HttpStatus.OK,
        Messages.PRODUCT_UPDATED,
        finalProduct,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /// Summary: Remove a product by ID along with its translations
  /// Params: id - ID of the product to remove
  /// Returns: Formatted response indicating successful deletion
  /// Throws: NotFoundException if the product does not exist
  /// Note: This method also deletes associated translations
  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.productRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
    }
    await this.translationRepository.delete({
      key: In([
        `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[0]}_${id}`,
        `${this.GROUP_NAME}_${this.TRANSLATABLE_FIELDS[1]}_${id}`,
      ]),
      group: 'product',
    });
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_DELETED, null);
  }

  async getTotalProducts(): Promise<number> {
    return await this.productRepository.count();
  }
}
