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

  async findById(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category', 'images'],
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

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

  async create(
    createProductDto: CreateProductDto,
  ): Promise<{ statusCode: number; message: string; data: Product }> {
    
    // we should use transaction because we are doing multiple operations
    // 1. create product
    // 2. create translations for name and description
    // 3. create product images (if any)
    // if any of these operations fail, we should rollback the transaction
    // to avoid partial data being saved
    // TypeORM provides QueryRunner for this purpose
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { images, category_id, name, description, ...productData } = createProductDto;

      const category = await queryRunner.manager.findOneBy(Category, {
        id: category_id,
      });
      if (!category) {
        throw new NotFoundException('Category not found');
      }
      
      const productEntity = queryRunner.manager.create(Product, {
        ...productData,
        name,
        description,
        category,
      });
      const savedProduct = await queryRunner.manager.save(productEntity);

      const defaultLanguage = 'en'; // default language code

      const translationsToCreate: Translation[] = [];

      if (name) {
        translationsToCreate.push(
          queryRunner.manager.create(Translation, {
            key: `product_name_${savedProduct.id}`,
            group: 'product',
            value: name,
            languageCode: defaultLanguage,
          })
        );
      }

      if (description) {
        translationsToCreate.push(
          queryRunner.manager.create(Translation, {
            key: `product_description_${savedProduct.id}`,
            group: 'product',
            value: description,
            languageCode: defaultLanguage,
          })
        );
      }

      if (translationsToCreate.length > 0) {
        await queryRunner.manager.save(translationsToCreate);
      }

      if (images && images.length > 0) {
        const productImages = images.map(img =>
          queryRunner.manager.create(ProductImage, {
            product: savedProduct,
            image_url: img.image_url,
            alt_text: img.alt_text,
            is_main: !!img.is_main,
          })
        );
        await queryRunner.manager.save(productImages);
      }
      
      await queryRunner.commitTransaction();
      
      const finalProduct = await this.findById(savedProduct.id);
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

  async update(
    id: number,
    updateProductDto: UpdateProductDto,
  ): Promise<{ statusCode: number; message: string; data: Product }> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
    }

    // Ignore images and category fields
    const { images, category_id, ...fieldsToUpdate } = updateProductDto;

    const updatedProduct = await this.productRepository.save({
      ...product,
      ...fieldsToUpdate,
    });

    return formatResponse(
      HttpStatus.OK,
      Messages.PRODUCT_UPDATED,
      updatedProduct,
    );
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.productRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
    }
    // Ayrıca, ilgili çevirileri de silmek isteyebilirsiniz
    await this.translationRepository.delete({
      key: In([`product_name_${id}`, `product_description_${id}`]),
      group: 'product',
    });
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_DELETED, null);
  }


  /**
   * YENİ YARDIMCI METOD
   * Verilen ürün listesi için MEVCUT TÜM çevirileri getirir ve
   * ürünlerin 'translations' alanına ekler.
   */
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

  /**
   * Bu metod değişmeden kalıyor. Belirli bir dil istendiğinde çalışacak.
   */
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
