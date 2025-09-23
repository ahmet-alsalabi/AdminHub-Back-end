import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductImage } from './entities/product-image.entity';
import { Product } from '../products/entities/product.entity';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';

@Injectable()
export class ProductImagesService {
  constructor(
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) { }

  async findById(id: number): Promise<ProductImage> {
    const image = await this.productImageRepository.findOneBy({ id });
    if (!image) throw new NotFoundException(Messages.PRODUCT_IMAGE_NOT_FOUND);
    return image;
  }

  async create(
    createProductImageDto: CreateProductImageDto,
  ): Promise<{ statusCode: number; message: string; data: ProductImage }> {
    const product = await this.productRepository.findOneBy({ id: createProductImageDto.product_id });
    if (!product) throw new NotFoundException(Messages.PRODUCT_NOT_FOUND);

    const createdImage = this.productImageRepository.create({ ...createProductImageDto, product });
    const savedImage = await this.productImageRepository.save(createdImage);
    return formatResponse(HttpStatus.CREATED, Messages.PRODUCT_IMAGE_CREATED, savedImage);
  }

  async findAll(): Promise<{ statusCode: number; message: string; data: ProductImage[] }> {
    const images = await this.productImageRepository.find();
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_IMAGES_RETRIEVED, images);
  }

  async findOne(
    id: number,
  ): Promise<{ statusCode: number; message: string; data: ProductImage }> {
    const image = await this.productImageRepository.findOneBy({ id }
    );
    if (!image) {
      throw new NotFoundException(`${Messages.PRODUCT_IMAGE_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_IMAGE_RETRIEVED, image);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.productImageRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.PRODUCT_IMAGE_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_IMAGE_DELETED, null);
  }
}
