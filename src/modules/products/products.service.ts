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
    private readonly ProductImageRepository: Repository<ProductImage>,
  ) { }

  async findById(id: number): Promise<Product> {
    const product = await this.productRepository.findOneBy({ id });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findImagesByProductId(productId: number): Promise<{ statusCode: number; message: string; data: ProductImage[] }> {

    const product = await this.productRepository.findOneBy({ id: productId });
    if (!product) throw new NotFoundException(Messages.PRODUCT_IMAGE_NOT_FOUND);

    const images = await this.ProductImageRepository.find({
      where: { product: { id: productId } },
      order: { id: 'ASC' },
    });
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_IMAGES_RETRIEVED, images);
  }
  async create(
    createProductDto: CreateProductDto,
  ): Promise<{ statusCode: number; message: string; data: Product }> {
    const category = await this.categoryRepository.findOneBy({ id: createProductDto.category_id });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const createdProduct = this.productRepository.create({ ...createProductDto, category });
    const savedProduct = await this.productRepository.save(createdProduct);
    return formatResponse(HttpStatus.CREATED, Messages.PRODUCT_CREATED, savedProduct);
  }

  async findAll(): Promise<{
    statusCode: number;
    message: string;
    data: Product[];
  }> {
    const products = await this.productRepository.find({
      relations: ['category'],
    });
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
    const product = await this.productRepository.findOneBy({ id });
    if (!product) {
      throw new NotFoundException(`${Messages.PRODUCT_NOT_FOUND} id: ${id}`);
    }

    const updatedProduct = await this.productRepository.save({
      ...product,
      ...updateProductDto,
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
