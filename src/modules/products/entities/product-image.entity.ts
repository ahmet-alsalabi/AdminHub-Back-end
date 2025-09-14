// src/products/entities/product-image.entity.ts

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { Product } from './product.entity';

@Entity('product_images')
export class ProductImage {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    image_url: string;

    @Column({ nullable: true })
    alt_text: string;

    // ----- İLİŞKİ -----
    // Bir resim sadece BİR ürüne aittir (Many-to-One)
    @ManyToOne(() => Product, (product) => product.images, {
        onDelete: 'CASCADE'
    })
    @JoinColumn({ name: 'product_id' }) // Veritabanında foreign key kolonunun adı
    product: Product;
}