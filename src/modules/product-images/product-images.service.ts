import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductImage } from './entities/product-image.entity';
import { Product } from '../products/entities/product.entity';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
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

    // If the new image is marked as main, set all other images of the same product to is_main = false
    if (createProductImageDto.is_main) {
      await this.productImageRepository.update(
        { product_id: createProductImageDto.product_id, is_main: true },
        { is_main: false }
      );
    }

    const createdImage = this.productImageRepository.create({
      ...createProductImageDto,
      is_main: Boolean(createProductImageDto.is_main),
      product,
    }); 
    const savedImage = await this.productImageRepository.save(createdImage);

    return formatResponse(HttpStatus.CREATED, Messages.PRODUCT_IMAGE_CREATED, savedImage);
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

  async update(
    id: number,
    updateProductImageDto: UpdateProductImageDto,
  ): Promise<{ statusCode: number; message: string; data: ProductImage }> {
    const image = await this.productImageRepository.findOneBy({ id });
    if (!image) {
      throw new NotFoundException(`Product image not found with id: ${id}`);
    }

    if (updateProductImageDto.is_main) {
      // Revoke any other main image for the same product
      await this.productImageRepository.update(
        { product_id: image.product_id, is_main: true },
        { is_main: false }
      );
    }
    const updatedImage = await this.productImageRepository.save({
      ...image,
      alt_text: updateProductImageDto.alt_text ?? image.alt_text,
      is_main: updateProductImageDto.is_main ?? image.is_main,
    });

    return formatResponse(HttpStatus.OK, "Product image updated successfully", updatedImage);
  }


  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.productImageRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.PRODUCT_IMAGE_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.PRODUCT_IMAGE_DELETED, null);
  }
}
