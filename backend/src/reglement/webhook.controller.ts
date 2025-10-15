import { Controller, Post, Headers, Body, RawBodyRequest, Req } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Request } from 'express';

@Controller('webhook')
export class WebhookController {
    private stripe: Stripe;

    constructor(
        private readonly paymentService: PaymentService,
        private configService: ConfigService
    ) {
        const stripeKey = this.configService.get('STRIPE_SECRET_KEY');
        if (!stripeKey) {
            throw new Error('STRIPE_SECRET_KEY must be defined');
        }
        this.stripe = new Stripe(stripeKey, {
            apiVersion: '2023-10-16' as Stripe.LatestApiVersion
        });
    }

    @Post('stripe')
    async handleStripeWebhook(
        @Headers('stripe-signature') signature: string,
        @Req() req: RawBodyRequest<Request>
    ) {
        if (!signature) {
            return { received: false, error: 'Missing stripe-signature header' };
        }

        const webhookSecret = this.configService.get('STRIPE_WEBHOOK_SECRET');
        if (!webhookSecret) {
            console.warn('STRIPE_WEBHOOK_SECRET is not set. Skipping signature verification.');
            try {
                // Proceed without verification
                const event = req.body;
                return await this.paymentService.handleWebhookEvent(event);
            } catch (error) {
                console.error('Error handling webhook:', error);
                return { received: false, error: error.message };
            }
        }

        try {
            // Make sure rawBody is a Buffer or string
            if (!req.rawBody) {
                throw new Error('Missing raw body');
            }

            const event = this.stripe.webhooks.constructEvent(
                req.rawBody as Buffer,
                signature,
                webhookSecret
            );

            return await this.paymentService.handleWebhookEvent(event);
        } catch (error) {
            console.error('Webhook error:', error);
            return { received: false, error: error.message };
        }
    }
} 