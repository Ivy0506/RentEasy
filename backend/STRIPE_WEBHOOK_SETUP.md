# Setting up Stripe Webhooks with ngrok

## Your ngrok URL
Your system is now accessible through the following URL:
`https://78cd-197-27-134-100.ngrok-free.app`

## Complete Setup Instructions

### 1. Update Your Environment Variables

Create or update your `.env` file with the following content:
```
STRIPE_SECRET_KEY=sk_test_REDACTED
STRIPE_PUBLIC_KEY=pk_test_REDACTED
FRONTEND_URL=http://localhost:4200
# Replace this with the actual webhook secret you get from Stripe
STRIPE_WEBHOOK_SECRET=whsec_REDACTED
```

### 2. Configure Webhook in Stripe Dashboard

1. Go to the Stripe Dashboard (https://dashboard.stripe.com/)
2. Navigate to **Developers > Webhooks**
3. Click "Add endpoint"
4. Enter your ngrok URL followed by the webhook endpoint:
   `https://78cd-197-27-134-100.ngrok-free.app/api/webhook/stripe`
5. For events to send, select:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
6. Click "Add endpoint"
7. Copy the signing secret provided by Stripe and update your `.env` file with it

### 3. Restart Your Server

```
npm run start:dev
```

### 4. Test Payment Flow with Checkout

1. Create a new checkout session for a reservation:
   ```
   POST https://78cd-197-27-134-100.ngrok-free.app/api/payments/checkout/2
   ```
   
   You'll get a response with a `sessionId` like:
   ```json
   {"sessionId":"cs_test_a1abcdef...."}
   ```

2. Open the Stripe Checkout URL in your browser:
   ```
   https://checkout.stripe.com/pay/cs_test_a1abcdef...
   ```

3. Use the test card information:
   - Card number: 4242 4242 4242 4242
   - Expiration date: Any future date
   - CVC: Any 3 digits

4. After completing the payment, Stripe will:
   - Redirect you to your success URL
   - Send a webhook event to your ngrok URL
   - Your server will process the payment and update the reservation

### 5. Verify the Payment

```
GET https://78cd-197-27-134-100.ngrok-free.app/api/payments/verify-checkout?session_id=cs_test_a1abcdef...
```

## JWT Authentication Note

If you encounter authentication issues, make sure to:
1. Get a fresh JWT token by logging in again
2. Include the token in the Authorization header: `Bearer your_token_here`
3. Ensure the token has not expired

## Important Notes

- ngrok URLs change each time you restart ngrok
- Your webhook endpoint in Stripe must be updated if your ngrok URL changes
- For production, use a permanent domain and HTTPS setup
- Webhook events can be monitored in the Stripe Dashboard under Developers > Webhooks > "View recent deliveries"

## Alternative: Using Stripe CLI for Local Testing

If ngrok is causing issues, you can use the Stripe CLI instead:

1. Download and install Stripe CLI from https://stripe.com/docs/stripe-cli
2. Login to your Stripe account:
   ```
   stripe login
   ```
3. Forward events to your local server:
   ```
   stripe listen --forward-to http://localhost:3000/api/webhook/stripe
   ```
4. The CLI will provide a webhook signing secret to use in your `.env` file 