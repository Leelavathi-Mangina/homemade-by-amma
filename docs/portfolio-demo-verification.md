# Homemade by Amma - Portfolio Demo Verification

## Release

- Version: v1.0.0-demo
- Verification date: 29 December 2026
- Verified application commit: de97762
- Status: Feature-frozen portfolio demonstration
- Frontend: https://homemade-by-amma-demo.vercel.app/
- Backend: https://homemade-by-amma-demo-api.onrender.com
- Health endpoint: /api/health

This deployment is a non-commercial portfolio demonstration.
Customers must use fictional details and Razorpay Test Mode.
No real orders are fulfilled and no real payments are accepted.

## Architecture

- Frontend: Next.js, React and Tailwind CSS on Vercel
- Backend: Node.js and Express on Render
- Database: MongoDB Atlas and Mongoose
- Authentication: JWT, HTTP-only cookies and role-based authorization
- Images: Cloudinary
- Payment integration: Razorpay Test Mode

The deployed demo uses homemade_by_amma_demo, separately from
the development database, with a database-scoped application user.

## Verified functionality

| Test | Result |
| --- | --- |
| Backend health and cloud deployment | Passed |
| Demo administrator authentication | Passed |
| Product and category management | Passed |
| Product creation and image management | Passed |
| Product availability controls | Passed |
| Order search, filtering and pagination | Passed |
| Normal test order and payment verification | Passed |
| Large order payment blocked before confirmation | Passed |
| Large order confirmation and payment | Passed |
| Refund recovery and reconciliation | Passed |
| Fresh end-to-end admin refund | Passed |
| Dashboard payment and refund totals | Passed |
| Unauthenticated admin access rejected (401) | Passed |
| Customer access to admin API rejected (403) | Passed |
| Invalid webhook signature rejected (400) | Passed |
| Controlled signed payment event accepted (200) | Passed |
| Controlled signed refund event accepted (200) | Passed |
| Backend automated tests | Passed |
| Frontend production build | Passed |
| Backend production dependency audit | Passed |
| Frontend production dependency audit | Passed |

## Demonstration transaction records

| Order | Amount | Order status | Payment status |
| --- | ---: | --- | --- |
| ORD-000001 | INR 500 | Cancelled | Refunded |
| ORD-000002 | INR 10000 | Confirmed | Paid |
| ORD-000003 | INR 500 | Cancelled | Refunded |

Verified dashboard totals:

- Total orders: 3
- Cancelled orders: 2
- Confirmed orders: 1
- Verified payments: INR 11000
- Completed refunds: INR 1000
- Net verified payments: INR 10000

These are simulated transaction totals, not business revenue,
profit or bank settlement figures.

## Refund failure and recovery case study

The first full refund request was rejected by the payment gateway.

The available test balance was INR 490, below the required INR 500.
Insufficient balance was the likely cause; the gateway returned
a generic HTTP 400 error rather than a specific balance error.

The backend preserved the refund operation ID, prevented a blind
duplicate submission, and marked the operation for reconciliation.

After another planned test order increased the available balance,
the same refund operation was retried using its original idempotency
key and identical request body. Gateway verification and reconciliation
successfully updated the order to Refunded.

A subsequent fresh refund initiated directly through the admin interface
also completed successfully.

The implementation demonstrates atomic database updates,
concurrency protection, idempotency, state management,
payment reconciliation and failure recovery.

## Webhook verification

The Razorpay Test Mode webhook is enabled and configured for:

- payment.captured
- order.paid
- refund.created
- refund.processed
- refund.failed

The deployed endpoint passed controlled signed-event checks against
existing verified transactions, including rejection of an invalid
signature.

Automatic delivery originating from Razorpay was not independently
confirmed. The signed tests establish endpoint behavior and signature
verification, not provider delivery reliability.

## Known limitations and future production requirements

- Render free-tier instances can experience cold starts and temporary
  availability delays.
- The current rate limiter is in-memory. Conservative proxy trust
  configuration can group requests behind a shared proxy. Trusted
  client IP handling and distributed rate limiting require further
  production review.
- Some existing Mongoose update calls still use a deprecated option.
- Production dependency audits passed at the time of verification;
  dependencies require continued maintenance.
- MongoDB development and demo databases are logically isolated
  but share the Atlas cluster.
- Before commercial launch, establish backups and recovery procedures,
  verify merchant and food-business compliance, confirm product prices,
  ingredients, allergens, shelf life and fulfilment policies, and
  complete live-payment and webhook reliability validation.
- Real commerce requires merchant approval, live payment credentials
  and suitable commercial hosting arrangements.

## Feature freeze

No additional features are required for this portfolio demonstration.
Future maintenance should focus on security, reliability and preparation
for a separately approved commercial launch.
