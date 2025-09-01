import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'about_us' })
export class AboutUs {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'text' })
  about_us: string;

  @Column({ type: 'text' })
  vision: string;

  @Column({ type: 'text' })
  mission: string;
}
