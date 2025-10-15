import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Stripe from 'stripe';
import { Reservation, ReservationStatus } from 'src/reservation/entities/reservation.entity';
import { Reglement, MethodePaiement, StatusPaiement } from './entities/reglement.entity';
import { ConfigService } from '@nestjs/config';
import { NotificationService } from 'src/notifications/notification.service';

@Injectable()
export class PaymentService {
    private stripe: Stripe;

    constructor(
        private configService: ConfigService,
        @InjectRepository(Reservation)
        private reservationRepository: Repository<Reservation>,
        @InjectRepository(Reglement)
        private reglementRepository: Repository<Reglement>,
        private notificationService: NotificationService
    ) {
        const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
        if (!stripeSecretKey) {
            throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
        }
        this.stripe = new Stripe(stripeSecretKey, { apiVersion: '2023-10-16' as Stripe.LatestApiVersion });
    }

    // Create a Stripe Checkout Session to redirect the user to Stripe's payment page
    async createCheckoutSession(reservationId: number): Promise<{ sessionId: string }> {
        const reservation = await this.reservationRepository.findOne({
            where: { id: reservationId },
            relations: ['client', 'vehicule']
        });

        if (!reservation) {
            throw new NotFoundException(`Réservation avec l'ID ${reservationId} non trouvée`);
        }

        if (reservation.statut !== ReservationStatus.PENDING_PAYMENT) {
            throw new BadRequestException('Cette réservation ne peut pas être payée dans son état actuel');
        }

        // Create a Checkout Session
        const session = await this.stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'eur',
                        product_data: {
                            name: `Location de ${reservation.vehicule.modele?.nom || 'véhicule'} ${reservation.vehicule.marque?.nom || ''}`,
                            description: `Du ${new Date(reservation.dateDebut).toLocaleDateString()} au ${new Date(reservation.dateFin).toLocaleDateString()}`,
                        },
                        unit_amount: Math.round(reservation.prixTotal * 100), // Amount in cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            expires_at: Math.floor(Date.now() / 1000) + 2100, // Session expire après 35 minutes (minimum requis par Stripe: 30 minutes)
            success_url: `${this.configService.get('FRONTEND_URL') || 'http://localhost:3000'}/reservation/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${this.configService.get('FRONTEND_URL') || 'http://localhost:3000'}/reservation/cancel?session_id={CHECKOUT_SESSION_ID}`,
            metadata: {
                reservationId: reservationId.toString(),
            },
        });

        return { sessionId: session.id };
    }

    // Verify a checkout session and confirm the reservation if payment was successful
    async verifyCheckoutSession(sessionId: string): Promise<{ success: boolean; message: string; reservationId?: number }> {
        try {
            console.log('🔍 Vérification de la session:', sessionId);
            const session = await this.stripe.checkout.sessions.retrieve(sessionId);
            console.log('💳 Statut du paiement:', session.payment_status);

            if (!session || !session.metadata?.reservationId) {
                console.error('❌ Session invalide ou ID de réservation manquant');
                throw new BadRequestException('Session de paiement invalide ou manquante');
            }

            const reservationId = parseInt(session.metadata.reservationId, 10);
            console.log('🔍 ID de réservation:', reservationId);
            
            const reservation = await this.reservationRepository.findOne({
                where: { id: reservationId },
                relations: ['vehicule', 'client']
            });

            if (!reservation) {
                console.error('❌ Réservation non trouvée:', reservationId);
                throw new NotFoundException(`Réservation avec l'ID ${reservationId} non trouvée`);
            }

            if (session.payment_status === 'paid') {
                console.log('✅ Paiement réussi, mise à jour du statut');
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

                // Envoyer une notification
                await this.notificationService.sendReservationApprovedNotification(reservation);

                return {
                    success: true,
                    message: 'Paiement vérifié et confirmé avec succès',
                    reservationId: reservationId
                };
            }

            return {
                success: false,
                message: `Paiement non complété (statut: ${session.payment_status})`,
                reservationId: reservationId
            };
        } catch (error) {
            console.error('❌ Erreur lors de la vérification:', error);
            throw new BadRequestException(`Erreur lors de la vérification du paiement: ${error.message}`);
        }
    }

    // For test/development only
    async simulatePayment(
        reservationId: number,
        cardInfo: {
            cardNumber: string;
            expDate: string;
            cvc: string;
        }
    ): Promise<{ success: boolean; message: string }> {
        console.log('🔄 Début de la simulation de paiement pour la réservation:', reservationId);
        
        // Find the reservation
        const reservation = await this.reservationRepository.findOne({
            where: { id: reservationId },
            relations: ['vehicule', 'client']
        });
        console.log('🔍 Statut actuel de la réservation:', reservation?.statut);

        if (!reservation) {
            console.error('❌ Réservation non trouvée:', reservationId);
            throw new NotFoundException(`Réservation avec l'ID ${reservationId} non trouvée`);
        }

        if (reservation.statut !== ReservationStatus.PENDING_PAYMENT) {
            console.error('❌ Statut invalide:', reservation.statut);
            throw new BadRequestException(`Cette réservation n'est pas en attente de paiement`);
        }

        // Check if vehicle is still available
        const isVehicleStillAvailable = await this.checkVehicleAvailability(
            reservation.vehicule.id,
            reservation.dateDebut,
            reservation.dateFin,
            reservation.id
        );
        console.log('🚗 Véhicule disponible:', isVehicleStillAvailable);

        if (!isVehicleStillAvailable) {
            console.warn('⚠️ Véhicule non disponible');
            reservation.statut = ReservationStatus.ANNULEE;
            await this.reservationRepository.save(reservation);
            return {
                success: false,
                message: 'Ce véhicule a été réservé entre-temps.'
            };
        }

        // Validate test card
        if (cardInfo.cardNumber !== '4242424242424242') {
            console.error('❌ Carte invalide:', cardInfo.cardNumber);
            return {
                success: false,
                message: 'Carte de test invalide. Utilisez 4242 4242 4242 4242.'
            };
        }

        console.log('✅ Mise à jour du statut de la réservation vers APPROUVEE');
        // Update reservation status
        reservation.statut = ReservationStatus.APPROUVEE;
        await this.reservationRepository.save(reservation);

        // Create payment record
        console.log('💰 Création du règlement');
        const reglement = this.reglementRepository.create({
            montant: reservation.prixTotal,
            methode: MethodePaiement.CARTE,
            status: StatusPaiement.EFFECTUE,
            reservation: reservation,
            date: new Date(),
            numeroCarte: '****' + cardInfo.cardNumber.slice(-4),
            dateExpiration: cardInfo.expDate
        });

        await this.reglementRepository.save(reglement);
        console.log('✅ Paiement enregistré avec succès');

        return {
            success: true,
            message: 'Paiement simulé avec succès. Réservation confirmée.'
        };
    }

    // Create a payment intent for mobile applications or custom checkout forms
    async initiatePayment(reservationId: number): Promise<{ clientSecret: string }> {
        const reservation = await this.reservationRepository.findOne({
            where: { id: reservationId },
            relations: ['client', 'vehicule']
        });

        if (!reservation) {
            throw new NotFoundException(`Réservation avec l'ID ${reservationId} non trouvée`);
        }

        if (reservation.statut !== ReservationStatus.PENDING_PAYMENT) {
            throw new BadRequestException('Cette réservation ne peut pas être payée dans son état actuel');
        }

        // Create a payment intent
        const paymentIntent = await this.stripe.paymentIntents.create({
            amount: Math.round(reservation.prixTotal * 100), // Convert to cents
            currency: 'eur',
            metadata: { reservationId: reservationId.toString() },
        });

        if (!paymentIntent.client_secret) {
            throw new BadRequestException('Échec de création du paiement');
        }

        return { clientSecret: paymentIntent.client_secret };
    }

    // Handle Stripe webhook events
    async handleWebhookEvent(event: any): Promise<{ received: boolean }> {
        switch (event.type) {
            case 'payment_intent.succeeded':
                return await this.handlePaymentIntentSucceeded(event.data.object);

            case 'checkout.session.completed':
                return await this.handleCheckoutSessionCompleted(event.data.object);

            default:
                // Unexpected event type
                console.log(`Unhandled event type ${event.type}`);
                return { received: true };
        }
    }

    private async handlePaymentIntentSucceeded(paymentIntent): Promise<{ received: boolean }> {
        // Extract reservation ID from metadata
        const reservationId = parseInt(paymentIntent.metadata?.reservationId, 10);
        if (!reservationId) {
            console.log('Paiement reçu sans ID de réservation dans les métadonnées');
            return { received: true };
        }

        // Find the reservation
        const reservation = await this.reservationRepository.findOne({
            where: { id: reservationId },
            relations: ['vehicule']
        });

        if (!reservation) {
            console.log(`Réservation avec l'ID ${reservationId} non trouvée`);
            return { received: true };
        }

        // Check if vehicle is still available
        const isVehicleStillAvailable = await this.checkVehicleAvailability(
            reservation.vehicule.id,
            reservation.dateDebut,
            reservation.dateFin,
            reservation.id
        );

        if (!isVehicleStillAvailable) {
            // If vehicle is no longer available, initiate refund
            await this.stripe.refunds.create({
                payment_intent: paymentIntent.id,
            });

            reservation.statut = ReservationStatus.ANNULEE;
            await this.reservationRepository.save(reservation);

            console.log(`Véhicule plus disponible pour la réservation ${reservationId}, remboursement initié`);
            return { received: true };
        }

        // Update reservation status to APPROUVEE
        reservation.statut = ReservationStatus.APPROUVEE;
        await this.reservationRepository.save(reservation);

        // Create payment record
        const reglement = this.reglementRepository.create({
            montant: reservation.prixTotal,
            methode: MethodePaiement.CARTE,
            status: StatusPaiement.EFFECTUE,
            reservation: reservation,
            date: new Date()
        });

        await this.reglementRepository.save(reglement);

        console.log(`Réservation ${reservationId} confirmée suite au paiement réussi`);
        return { received: true };
    }

    private async handleCheckoutSessionCompleted(session): Promise<{ received: boolean }> {
        // Only handle if payment is successful
        if (session.payment_status !== 'paid') {
            return { received: true };
        }

        // Extract reservation ID from metadata
        const reservationId = parseInt(session.metadata?.reservationId, 10);
        if (!reservationId) {
            console.log('Session de checkout complétée sans ID de réservation dans les métadonnées');
            return { received: true };
        }

        // Find the reservation
        const reservation = await this.reservationRepository.findOne({
            where: { id: reservationId },
            relations: ['vehicule']
        });

        if (!reservation) {
            console.log(`Réservation avec l'ID ${reservationId} non trouvée`);
            return { received: true };
        }

        // Check if vehicle is still available
        const isVehicleStillAvailable = await this.checkVehicleAvailability(
            reservation.vehicule.id,
            reservation.dateDebut,
            reservation.dateFin,
            reservation.id
        );

        if (!isVehicleStillAvailable) {
            // If vehicle is no longer available, initiate refund
            if (session.payment_intent) {
                await this.stripe.refunds.create({
                    payment_intent: session.payment_intent.toString(),
                });
            }

            reservation.statut = ReservationStatus.ANNULEE;
            await this.reservationRepository.save(reservation);

            console.log(`Véhicule plus disponible pour la réservation ${reservationId}, remboursement initié`);
            return { received: true };
        }

        // Update reservation status to APPROUVEE
        reservation.statut = ReservationStatus.APPROUVEE;
        await this.reservationRepository.save(reservation);

        // Create payment record
        const reglement = this.reglementRepository.create({
            montant: reservation.prixTotal,
            methode: MethodePaiement.CARTE,
            status: StatusPaiement.EFFECTUE,
            reservation: reservation,
            date: new Date()
        });

        await this.reglementRepository.save(reglement);

        console.log(`Réservation ${reservationId} confirmée suite à la session de checkout complétée`);
        return { received: true };
    }

    private async checkVehicleAvailability(
        vehicleId: number,
        startDate: Date,
        endDate: Date,
        excludeReservationId?: number
    ): Promise<boolean> {
        const startDateObj = new Date(startDate);
        const endDateObj = new Date(endDate);

        // Find overlapping reservations with status PENDING_PAYMENT or APPROUVEE (confirmed)
        const query = this.reservationRepository
            .createQueryBuilder('reservation')
            .where('reservation.vehicule.id = :vehicleId', { vehicleId })
            .andWhere('reservation.statut IN (:...statuses)', {
                statuses: [ReservationStatus.PENDING_PAYMENT, ReservationStatus.APPROUVEE]
            })
            .andWhere(
                '(reservation.dateDebut <= :endDate AND reservation.dateFin >= :startDate)',
                { startDate: startDateObj, endDate: endDateObj }
            );

        // Exclude the current reservation if ID is provided
        if (excludeReservationId) {
            query.andWhere('reservation.id != :excludeReservationId', { excludeReservationId });
        }

        const overlappingReservations = await query.getCount();

        return overlappingReservations === 0;
    }

    // This function should be called by a scheduled task (cron job)
    async cleanupPendingReservations(): Promise<void> {
        const fifteenMinutesAgo = new Date();
        fifteenMinutesAgo.setMinutes(fifteenMinutesAgo.getMinutes() - 15);

        // Find all reservations with PENDING_PAYMENT status older than 15 minutes
        const pendingReservations = await this.reservationRepository
            .createQueryBuilder('reservation')
            .where('reservation.statut = :status', { status: ReservationStatus.PENDING_PAYMENT })
            .andWhere('reservation.updatedAt < :time', { time: fifteenMinutesAgo })
            .getMany();

        // Update their status to ANNULEE
        for (const reservation of pendingReservations) {
            reservation.statut = ReservationStatus.ANNULEE;
            await this.reservationRepository.save(reservation);
        }
    }
} 