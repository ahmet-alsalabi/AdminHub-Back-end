// src/data-source.ts
import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';

// .env dosyasını CLI'nin okuyabilmesi için bu satır gerekli
config();

export const dataSourceOptions: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? '3306', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  // Bu yolları AppModule'deki ile aynı tutun
  entities: ['dist/**/*.entity{.ts,.js}'],
  migrations: ['dist/db/migrations/*{.ts,.js}'],
  // if befor build  'src/db/migrations/*{.ts,.js}'
  // migrations: ['src/db/migrations/*{.ts,.js}'],
  // entities: ['src/**/*.entity{.ts,.js}'],

  // CLI için bu ayarların bir önemi yok ama tutarlılık için kalabilir
  synchronize: process.env.DB_SYNCHRONIZE === 'true',
};

// TypeORM CLI bu 'dataSource' export'unu arayacak
const dataSource = new DataSource(dataSourceOptions);
export default dataSource;