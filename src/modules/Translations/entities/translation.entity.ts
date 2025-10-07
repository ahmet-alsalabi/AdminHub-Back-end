import {
Entity,
PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
Index,
} from 'typeorm';

@Entity('translations')
// 'key' and 'languageCode' columns must be unique together
@Index(['key', 'languageCode'], { unique: true })
export class Translation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ nullable: false })
    key: string;

    @Column({ nullable: false })
    group: string; // 'product', 'category', 'ui' etc.

    @Column({ type: 'text', nullable: false })
    value: string;

    @Column({ nullable: false })
    languageCode: string; // 'tr', 'en' etc.

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}