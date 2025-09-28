import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';

@Entity('product_images')

export class ProductImage {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ nullable: false })
    product_id: number;

    @ManyToOne(() => Product, (product) => product.images, {
        onDelete: 'CASCADE'
    })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @Column({ nullable: false })
    image_url: string;

    @Column()
    alt_text: string;

    @Column({ type: 'boolean', default: false })
    is_main: boolean;
}
