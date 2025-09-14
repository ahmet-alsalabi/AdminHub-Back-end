import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
} from 'typeorm';
import { ProductImage } from './product-image.entity';

@Entity('products')
export class Product {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ nullable: false })
    category_id: number;

    @Column({ nullable: false })
    name: string;

    @Column({ nullable: false, unique: true })
    slug: string;

    @Column({ nullable: true })
    description: string;

    @Column({ nullable: true })
    stock_quantity: number;

    @Column({ nullable: true })
    is_active: boolean;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

  // ----- YENİ İLİŞKİ ALANI -----
    // Bir ürün, BİRDEN ÇOK resme sahip olabilir (One-to-Many)
    @OneToMany(() => ProductImage, (image) => image.product, {
        cascade: true, // Product kaydedildiğinde ilişkili resimleri de kaydet
    })
    images: ProductImage[];
}