import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PaymentService } from '../reglement/payment.service';

@Injectable()
export class ReservationScheduler {
    private readonly logger = new Logger(ReservationScheduler.name);

    constructor(private readonly paymentService: PaymentService) { }

    @Cron(CronExpression.EVERY_MINUTE)
    async handleCleanupPendingReservations() {
        this.logger.debug('Checking for expired pending reservations...');

        try {
            await this.paymentService.cleanupPendingReservations();
            this.logger.debug('Pending reservations cleanup completed');
        } catch (error) {
            this.logger.error(`Error during cleanup of pending reservations: ${error.message}`);
        }
    }
} 