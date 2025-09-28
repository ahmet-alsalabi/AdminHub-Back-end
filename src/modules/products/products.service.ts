import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
  ) { }

  async findById(id: number): Promise<Product> {
    const product = await this.productRepository.findOneBy({ id });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findImagesByProductId(productId: number): Promise<{ statusCode: number; message: string; data: ProductImage[] }> {

    const product = await this.productRepository.findOneBy({ id: productId });
    if (!product) throw new NotFoundException(Messages.PRODUCT_IMAGE_NOT_FOUND);

    const images = await this.productImageRepository.find({
      where: { product: { id: productId } },
      order: { id: 'ASC' },
    });
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_IMAGES_RETRIEVED, images);
  }

  async create(
    createProductDto: CreateProductDto,
  ): Promise<{ statusCode: number; message: string; data: Product }> {
    // 1. Check if the category exists
    const category = await this.categoryRepository.findOneBy({ id: createProductDto.category_id });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // 2. Create the product without the images
    const { images, ...productData } = createProductDto; // ignore images in DTO
    const createdProduct = this.productRepository.create({ ...productData, category });
    const savedProduct = await this.productRepository.save(createdProduct);

    // 3. If images are provided, create and link them after saving the product
    if (images && images.length > 0) {
      const productImages = images.map(img =>
        this.productImageRepository.create({
          product_id: savedProduct.id,
          image_url: img.image_url,
          alt_text: img.alt_text,
          is_main: !!img.is_main,
        })
      );
      await this.productImageRepository.save(productImages);
    }

    // 4. Return formatted response
    return formatResponse(HttpStatus.CREATED, Messages.PRODUCT_CREATED, savedProduct);
  }

  async findAll(): Promise<{
    statusCode: number;
    message: string;
    data: Product[];
  }> {
    const products = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect(
        'product.images',
        'image',
        'image.is_main = :isMain',
        { isMain: true },
      )
      .getMany();

    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  async findActive(): Promise<{
  statusCode: number;
  message: string;
  data: Product[];
}> {
  const products = await this.productRepository
    .createQueryBuilder('product')
    .leftJoinAndSelect('product.category', 'category')
    .leftJoinAndSelect(
      'product.images',
      'image',
      'image.is_main = :isMain',
      { isMain: true },
    )
    .where('product.is_active = :isActive', { isActive: true })
    .getMany();

  return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
}

  async findFeatured(): Promise<{
    statusCode: number;
    message: string;
    data: Product[];
  }> {
    const products = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect(
        'product.images',
        'image',
        'image.is_main = :isMain',
        { isMain: true },
      )
      .where('product.is_featured = :isFeatured', { isFeatured: true })
      .andWhere('product.is_active = :isActive', { isActive: true })
      .getMany();

    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  async findOne(
    productId: number,
  ): Promise<{ statusCode: number; message: string; data: Product }> {
    const product = await this.productRepository.findOneBy({ id: productId });
    if (!product) {
      throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${productId}`);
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

    return formatResponse(HttpStatus.OK, Messages.PRODUCT_UPDATED, updatedProduct);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.productRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_DELETED, null);
  }
}
