import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { CategoriesModule } from '../categories/categories.module';
import { ProductsModule } from '../products/products.module';
import { CommunicationRequestModule } from '../communication-requests/communication-requests.module';

@Module({
  imports: [CategoriesModule, ProductsModule, CommunicationRequestModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
