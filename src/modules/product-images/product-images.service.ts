import { Injectable, HttpStatus, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { ProductImage } from './entities/product-image.entity';
import { Product } from '../products/entities/product.entity';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';
import * as fs from 'fs';
import { join } from 'path';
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

    let isMain = false;
    const hasMain = await this.productImageRepository.count({
      where: { product_id: createProductImageDto.product_id, is_main: true },
    });
    if (!hasMain) {
      isMain = true;
    } else if (createProductImageDto.is_main) {
      isMain = true;
      await this.productImageRepository.update(
        { product_id: createProductImageDto.product_id, is_main: true },
        { is_main: false },
      );
    }

    const createdImage = this.productImageRepository.create({
      ...createProductImageDto,
      is_main: isMain,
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
    if (image.is_main && updateProductImageDto.is_main === false) {
      const otherImages = await this.productImageRepository.count({
        where: { product_id: image.product_id, id: Not(id) },
      });

      if (otherImages === 0) {
        throw new BadRequestException(
          "لا يمكن تعديل الصورة الوحيدة الرئيسية وجعلها غير رئيسية."
        );
      }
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


  async remove(id: number): Promise<{ deleted: boolean; message: string }> {
    const productImage = await this.productImageRepository.findOneBy({ id });
    if (!productImage) {
      return { deleted: false, message: "الصورة غير موجودة أو تم حذفها بالفعل" };
    }
    const otherImages = await this.productImageRepository.find({
      where: { product_id: productImage.product_id, id: Not(id) },
      order: { id: "ASC" },
    });
    if (productImage.is_main && otherImages.length === 0) {
      return { deleted: false, message: "لا يمكن حذف الصورة الرئيسية لأنها الصورة الوحيدة للمنتج." };
    }
    if (productImage.image_url) {
      const imagePath = join(process.cwd(), productImage.image_url);
      if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
    }
    await this.productImageRepository.delete(id);
    if (productImage.is_main && otherImages.length > 0) {
      await this.productImageRepository.update(
        { id: otherImages[0].id },
        { is_main: true }
      );
    }
    return { deleted: true, message: "تم حذف الصورة بنجاح" };
  }
}
