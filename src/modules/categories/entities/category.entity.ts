import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { Translatable } from 'src/common/helpers/translation-helper/translation-helper.service';

@Entity('categories')
export class Category implements Translatable {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: false })
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: false })
  image_url: string;

  @Column()
  alt_text: string;

  @Column({ type: 'int', default: 0, nullable: false })
  priority: number;

  @OneToMany(() => Product, (product) => product.category, {
    cascade: true,
  })
  products: Product[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // NOT: This field is not a database column, it's just for holding results
  translations: any;
}
