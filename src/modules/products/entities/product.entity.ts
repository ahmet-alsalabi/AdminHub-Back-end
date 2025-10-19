import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ProductImage } from '../../product-images/entities/product-image.entity';
import { Category } from '../../categories/entities/category.entity';
import { Translatable } from 'src/common/helpers/translation-helper/translation-helper.service';

@Entity('products')
export class Product implements Translatable {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  category_id: number;

  @ManyToOne(() => Category, (category) => category.products, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column({ nullable: false })
  name: string;

  @Column({ nullable: false, unique: true })
  slug: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  stock_quantity: number;

  @Column({ default: 0, nullable: false })
  priority: number;

  @Column({ nullable: true })
  is_active: boolean;

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // En: A product can have MANY images (One-to-Many)
  @OneToMany(() => ProductImage, (image) => image.product, {
    cascade: true, // Product kaydedildiğinde ilişkili resimleri de kaydet
  })
  images: ProductImage[];

  // NOT: This field is not a database column, it's just for holding results
  translations: any;
}
