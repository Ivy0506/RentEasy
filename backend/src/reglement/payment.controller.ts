import {
    Controller,
    Post,
    Body,
    Param,
    UseGuards,
    Request,
    ParseIntPipe,
    BadRequestException,
    Get,
    Query,
    NotFoundException
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { PaymentService } from './payment.service';
import { ReservationStatus } from 'src/reservation/entities/reservation.entity';
import { MethodePaiement, StatusPaiement } from './entities/reglement.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import { Reglement } from './entities/reglement.entity';

class SimulatePaymentDto {
    cardNumber: string;
    expDate: string;
    cvc: string;
}

@ApiTags('payments')
@ApiBearerAuth('JWT-auth')
@Controller('payments')
export class PaymentController {
    constructor(
        private readonly paymentService: PaymentService,
        @InjectRepository(Reservation)
        private readonly reservationRepository: Repository<Reservation>,
        @InjectRepository(Reglement)
        private readonly reglementRepository: Repository<Reglement>
    ) { }

    @Post('checkout/:reservationId')
    @ApiOperation({ summary: 'Create a Stripe checkout session for a reservation' })
    @ApiResponse({ status: 200, description: 'Checkout session created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid reservation status' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Reservation not found' })
    @UseGuards(JwtAuthGuard)
    async createCheckoutSession(
        @Param('reservationId', ParseIntPipe) reservationId: number
    ) {
        return this.paymentService.createCheckoutSession(reservationId);
    }

    @Get('verify-checkout')
    @ApiOperation({ summary: 'Verify a checkout session after payment' })
    @ApiResponse({ status: 200, description: 'Checkout session verified' })
    @ApiResponse({ status: 400, description: 'Invalid session ID' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @UseGuards(JwtAuthGuard)
    async verifyCheckoutSession(
        @Query('session_id') sessionId: string
    ) {
        if (!sessionId) {
            throw new BadRequestException('Session ID is required');
        }
        return this.paymentService.verifyCheckoutSession(sessionId);
    }

    @Post('simulate-payment/:reservationId')
    @ApiOperation({ summary: 'Simulate a payment for testing (development only)' })
    @ApiResponse({ status: 200, description: 'Payment successfully simulated' })
    @ApiResponse({ status: 400, description: 'Invalid input or reservation status' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Reservation not found' })
    @UseGuards(JwtAuthGuard)
    async simulatePayment(
        @Param('reservationId', ParseIntPipe) reservationId: number,
        @Body() simulatePaymentDto: SimulatePaymentDto,
        @Request() req
    ) {
        if (!simulatePaymentDto.cardNumber || !simulatePaymentDto.expDate || !simulatePaymentDto.cvc) {
            throw new BadRequestException('Card information is incomplete');
        }

        return this.paymentService.simulatePayment(
            reservationId,
            {
                cardNumber: simulatePaymentDto.cardNumber,
                expDate: simulatePaymentDto.expDate,
                cvc: simulatePaymentDto.cvc
            }
        );
    }

    @Post('initiate/:reservationId')
    @ApiOperation({ summary: 'Initiate a payment and get the client secret for mobile/custom checkout' })
    @ApiResponse({ status: 200, description: 'Payment initiated successfully' })
    @ApiResponse({ status: 400, description: 'Invalid reservation status' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Reservation not found' })
    @UseGuards(JwtAuthGuard)
    async initiatePayment(
        @Param('reservationId', ParseIntPipe) reservationId: number,
        @Request() req
    ) {
        return this.paymentService.initiatePayment(reservationId);
    }

    @Post('confirm-payment')
    @ApiOperation({ summary: 'Confirmer un paiement' })
    @ApiResponse({ status: 200, description: 'Paiement confirmé avec succès' })
    @ApiResponse({ status: 400, description: 'Données de paiement invalides' })
    @UseGuards(JwtAuthGuard)
    async confirmPayment(
        @Body() paymentData: { reservationId: number }
    ) {
        const reservation = await this.reservationRepository.findOne({
            where: { id: paymentData.reservationId },
            relations: ['vehicule', 'client']
        });

        if (!reservation) {
            throw new NotFoundException(`Réservation avec l'ID ${paymentData.reservationId} non trouvée`);
        }

        // Mettre à jour le statut de la réservation
        reservation.statut = ReservationStatus.APPROUVEE;
        await this.reservationRepository.save(reservation);

        // Créer l'enregistrement de paiement
        const reglement = this.reglementRepository.create({
            montant: reservation.prixTotal,
            methode: MethodePaiement.CARTE,
            status: StatusPaiement.EFFECTUE,
            reservation: reservation,
            date: new Date()
        });

        await this.reglementRepository.save(reglement);

        return {
            success: true,
            message: 'Paiement confirmé avec succès',
            reservationId: paymentData.reservationId
        };
    }

    @Get('check-stripe-session')
    @ApiOperation({ summary: 'Check a Stripe session status' })
    @ApiResponse({ status: 200, description: 'Session checked successfully' })
    @ApiResponse({ status: 400, description: 'Invalid session ID' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @UseGuards(JwtAuthGuard)
    async checkStripeSession(
        @Query('session_id') sessionId: string,
        @Query('include_reservation') includeReservation?: boolean
    ) {
        if (!sessionId) {
            throw new BadRequestException('Session ID is required');
        }
        return this.paymentService.verifyCheckoutSession(sessionId);
    }
} 