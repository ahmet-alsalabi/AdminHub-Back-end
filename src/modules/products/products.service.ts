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

@Injectable()
export class ProductsService {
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
      const defaultLanguage = 'en'; // varsayılan dil kodu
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
        ...productData,
        name: defaultTranslation.name,
        description: defaultTranslation.description,
        category,
      });
      const savedProduct = await queryRunner.manager.save(productEntity);

      const translationsToCreate: Translation[] = [];
      for (const langCode in translations) {
        const translationData = translations[langCode];

        translationsToCreate.push(
          queryRunner.manager.create(Translation, {
            key: `product_name_${savedProduct.id}`,
            group: 'product',
            value: translationData.name,
            languageCode: langCode,
          }),
        );

        if (translationData.description) {
          translationsToCreate.push(
            queryRunner.manager.create(Translation, {
              key: `product_description_${savedProduct.id}`,
              group: 'product',
              value: translationData.description,
              languageCode: langCode,
            })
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
      await this.applyAllTranslations([finalProduct]);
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
    });
    if (lang) {
      await this.applyTranslations(products, lang);
    } else {
      await this.applyAllTranslations(products);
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
    });
    if (lang) {
      await this.applyTranslations(products, lang);
    } else {
      await this.applyAllTranslations(products);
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
    });
    if (lang) {
      await this.applyTranslations(products, lang);
    } else {
      await this.applyAllTranslations(products);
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
      await this.applyTranslations([product], lang);
    } else {
      await this.applyAllTranslations([product]);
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
        const defaultLanguage = 'en';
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
              { key: `product_name_${id}`, group: 'product' },
              { key: `product_description_${id}`, group: 'product' },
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
            const nameKey = `product_name_${id}`;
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
            const descriptionKey = `product_description_${id}`;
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
      await this.applyAllTranslations([finalProduct]);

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
      key: In([`product_name_${id}`, `product_description_${id}`]),
      group: 'product',
    });
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_DELETED, null);
  }


  /// Summary: Apply all translations to a list of products without filtering by language
  /// Params: products - array of products to apply translations to
  /// Returns: void (products are modified in place)
  private async applyAllTranslations(products: Product[]): Promise<void> {
    if (!products || products.length === 0) {
      return;
    }

    const keysToFetch: string[] = [];
    // Hızlı erişim için ürünleri ID'leri ile bir haritaya (map) koyalım
    const productsMap = new Map<number, Product>();
    for (const product of products) {
      keysToFetch.push(`product_name_${product.id}`);
      keysToFetch.push(`product_description_${product.id}`);
      // Her ürünün translations alanını boş bir obje olarak başlatalım
      product.translations = {};
      productsMap.set(product.id, product);
    }

    // Dil filtresi OLMADAN tüm çevirileri çek
    const allTranslations = await this.translationRepository.find({
      where: { key: In(keysToFetch), group: 'product' },
    });

    // Çevirileri ilgili ürünün, ilgili dil kodunun altına yerleştir
    for (const t of allTranslations) {
      const keyParts = t.key.split('_');
      const type = keyParts[1]; // 'name' veya 'description'
      const id = parseInt(keyParts[2], 10);

      const product = productsMap.get(id);
      if (product) {
        // Eğer o dile ait bir obje henüz yoksa oluştur
        if (!product.translations[t.languageCode]) {
          product.translations[t.languageCode] = {};
        }
        // İlgili alana değeri ata
        product.translations[t.languageCode][type] = t.value;
      }
    }
  }


  /// Summary: Apply translations to a list of products for a specific language
  /// Params: products - array of products to apply translations to, languageCode - target language code
  /// Returns: void (products are modified in place)
  private async applyTranslations(
    products: Product[],
    languageCode: string,
  ): Promise<void> {
    // ... Bu metodun içeriği önceki cevaptaki gibi aynı kalıyor ...
    if (!products || products.length === 0) {
      return;
    }
    const keysToFetch: string[] = [];
    for (const product of products) {
      keysToFetch.push(`product_name_${product.id}`);
      keysToFetch.push(`product_description_${product.id}`);
    }
    const translations = await this.translationRepository.find({
      where: {
        key: In(keysToFetch),
        languageCode: languageCode,
        group: 'product',
      }
    });
    const translationsMap = new Map<string, string>();
    for (const t of translations) {
      translationsMap.set(t.key, t.value);
    }
    for (const product of products) {
      const nameKey = `product_name_${product.id}`;
      const descriptionKey = `product_description_${product.id}`;
      if (translationsMap.has(nameKey)) {
        product.name = translationsMap.get(nameKey) ?? '';
      }
      if (translationsMap.has(descriptionKey)) {
        product.description = translationsMap.get(descriptionKey) ?? '';
      }
    }
  }

  async getTotalProducts(): Promise<number> {
    return await this.productRepository.count();
  }
}
