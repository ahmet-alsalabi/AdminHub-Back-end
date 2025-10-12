import { Translatable } from 'src/common/helpers/translation-helper/translation-helper.service';
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'about_us' })
export class AboutUs implements Translatable {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'text' })
  about_us: string;

  @Column({ type: 'text' })
  vision: string;

  @Column({ type: 'text' })
  mission: string;

  translations: any;
}