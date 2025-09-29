import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { ProductImage } from '../product-images/entities/product-image.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>
  ) { }

  async findById(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) throw new NotFoundException(Messages.CATEGORY_NOT_FOUND);
    return category;
  }

  async findProductsByCategoryId(categoryId: number): Promise<{ statusCode: number; message: string; data: Product[] }> {
    const category = await this.categoryRepository.findOneBy({ id: categoryId });
    if (!category) throw new NotFoundException(Messages.CATEGORY_NOT_FOUND);

    const products = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect(
        'product.images',
        'image',
        'image.is_main = :isMain',
        { isMain: true },
      )
      .where('product.category_id = :categoryId', { categoryId })
      .orderBy('product.id', 'ASC')
      .getMany();

    return formatResponse(HttpStatus.OK, Messages.PRODUCTS_RETRIEVED, products);
  }

  async create(
    createCategoryDto: CreateCategoryDto,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    // Ignore any products present in the DTO
    const { products, ...categoryData } = createCategoryDto;

    const createdCategory = this.categoryRepository.create(categoryData);
    const savedCategory = await this.categoryRepository.save(createdCategory);

    return formatResponse(HttpStatus.CREATED, Messages.CATEGORY_CREATED, savedCategory);
  }

  async findAll(): Promise<{
    statusCode: number;
    message: string;
    data: Category[];
  }> {
    const categories = await this.categoryRepository
      .createQueryBuilder('category')
      .loadRelationCountAndMap('category.productCount', 'category.products')
      .getMany(); return formatResponse(HttpStatus.OK, Messages.CATEGORIES_RETRIEVED, categories);
  }

  async findOne(
    id: number,
  ): Promise<{ statusCode: number; message: string; data: Category }> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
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
    return formatResponse(HttpStatus.OK, Messages.CATEGORY_UPDATED, updatedCategory);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ["products", "products.images"],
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
          await this.productImageRepository.delete(img.id); // نمسح من الجدول
        }
      }
    }
    for (const product of category.products) {
      await this.productRepository.delete(product.id);
    }
    const result = await this.categoryRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`${Messages.CATEGORY_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.CATEGORY_DELETED, null);
  }
}
