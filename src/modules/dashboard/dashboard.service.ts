import { Injectable } from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service';
import { ProductsService } from '../products/products.service';
import { CommunicationRequestService } from '../communication-requests/communication-requests.service';

@Injectable()
export class DashboardService {
    constructor(
        private readonly categoriesService: CategoriesService,
        private readonly productsService: ProductsService,
        private readonly communicationRequestsService: CommunicationRequestService,
    ) { }

    async getDashboardSummary() {
        const [
            categories_total,
            products_total,
            communicationTotal,
            communicationPending,
            communicationInProgress,
            communicationCompleted
        ] = await Promise.all([
            this.categoriesService.getTotalCategories(),
            this.productsService.getTotalProducts(),
            this.communicationRequestsService.getTotalRequests(),
            this.communicationRequestsService.getPendingRequests(),
            this.communicationRequestsService.getInProgressRequests(),
            this.communicationRequestsService.getCompletedRequests(),
        ]);

        return {
            statusCode: 200,
            message: 'Dashboard summary fetched successfully',
            data: {
                categories_total,
                products_total,
                communication_requests: {
                    total: communicationTotal,
                    pending: communicationPending,
                    in_progress: communicationInProgress,
                    completed: communicationCompleted,
                },
            },
        };
    }
}
