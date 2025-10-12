import { Entity, PrimaryGeneratedColumn, Column} from 'typeorm';

@Entity({ name: 'co_information' })
export class CoInformation {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'text', nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'text', nullable: true })
  email: string;

  @Column({ type: 'text', nullable: true })
  tikTok: string;

  @Column({ type: 'text', nullable: true })
  instagram: string;

  @Column({ type: 'text', nullable: true })
  facebook: string;

  @Column({ type: 'text', nullable: true })
  youtube: string;

  @Column({ type: 'text', nullable: true })
  twitter: string;

  translations: any;

}
