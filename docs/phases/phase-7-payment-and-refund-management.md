# Phase 7 - Razorpay Payment and Refund Management

## 1. Overview

This phase implements the online payment and refund lifecycle for
Homemade by Amma.

The application supports immediate full payments for normal orders
and payments after administrator confirmation for large orders.

Food preparation is permitted only after the backend confirms
that the full payment has been captured successfully.

The implementation uses Razorpay in Test Mode during development.

---

## 2. Finalized Business Requirements

| Requirement | Decision |
|---|---|
| Normal-order payment | Full payment immediately after order placement |
| Large-order payment | Full payment after administrator confirmation |
| Payment methods | Razorpay online payments only |
| Food preparation | Begin only after verified full payment |
| Failed payment | Allow safe retry of the same eligible order |
| Unpaid order cancellation | Administrator can cancel if payment has not been initiated |
| Unresolved payment | Resolve before cancellation |
| Paid order cancellation | Administrator can cancel and request a full refund |
| Cancellation during preparation | Requires explicit exceptional approval |
| Partial refunds | Not supported in Version 1 |
| Customer self-service cancellation | Not supported in Version 1 |
| Refund completion | Confirm using Razorpay before marking Refunded |

---

## 3. Technology Stack

- Next.js App Router
- React
- Tailwind CSS
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- Razorpay Orders, Payments and Refunds APIs
- Node.js Crypto
- Node.js Test Runner

---

## 4. Payment Architecture

```text
Customer
    |
    v
Checkout / Order Details
    |
    v
Express Payment API
    |
    +-- Authentication and ownership validation
    +-- Payment eligibility validation
    +-- Server-side amount calculation
    +-- Atomic payment creation
    |
    v
Razorpay Checkout
    |
    v
Backend Payment Verification
    |
    +-- Signature verification
    +-- Captured payment validation
    +-- Gateway order validation
    |
    v
MongoDB
    |
    v
Administrator can begin preparation
```

The frontend does not determine whether payment is successful.

The backend independently verifies the payment against Razorpay
before updating the order.

---

## 5. Normal-order Workflow

```text
Order placed
    |
    v
Pending order
    |
    v
Customer pays full amount
    |
    v
Backend verifies captured payment
    |
    v
Payment status: Paid
    |
    v
Admin confirms order
    |
    v
Preparing
    |
    v
Ready for Delivery
    |
    v
Out for Delivery
    |
    v
Delivered
```

After checkout, the customer is redirected directly to the
order details page.

The customer can initiate Razorpay Checkout using Pay Now.

---

## 6. Large-order Workflow

```text
Large order placed
    |
    v
Pending administrator confirmation
    |
    v
Administrator confirms order
    |
    v
Customer pays full amount
    |
    v
Backend verifies captured payment
    |
    v
Administrator starts preparation
```

If any item in an order is classified as a large order, payment
requires administrator confirmation.

---

## 7. Order and Payment States

### Order statuses

- Pending
- Confirmed
- Preparing
- Ready for Delivery
- Out for Delivery
- Delivered
- Cancelled

### Payment statuses

- Pending
- Paid
- Failed
- Refunded

Order status and payment status are separate lifecycle fields.

A failed Razorpay payment attempt does not necessarily change
the local order payment status to Failed. Retry eligibility is
determined by checking the actual gateway payment attempts.

---

## 8. Payment Creation States

File:

```text
server/src/constants/paymentCreationStatus.js
```

| State | Meaning |
|---|---|
| idle | No payment creation operation has started |
| creating | Payment creation is reserved atomically |
| created | A Razorpay order ID has been persisted |
| reconciliation_required | Gateway or database outcome requires investigation |

These states track gateway order creation independently of
the customer's payment status.

---

## 9. Payment-related Order Schema

File:

```text
server/src/models/Order.js
```

Important fields:

```javascript
{
  paymentStatus,
  paymentVerifiedAt,
  paymentCreationStatus,
  paymentCreationOperationId,
  paymentCreationStartedAt,
  razorpayOrderId,
  razorpayOrderCreatedAt,
  razorpayPaymentId,
  razorpaySignature
}
```

The payment verification timestamp records the time at which
the application confirmed a captured payment.

It is not the gateway transaction creation timestamp.

Legacy Paid or Refunded statuses alone are not evidence of
verified payment or verified refund.

Unique partial indexes protect non-empty Razorpay order,
payment and refund IDs from duplication.

---

## 10. Payment Eligibility

File:

```text
server/src/utils/paymentEligibility.js
```

The validation prevents payment for:

- Cancelled orders.
- Already paid orders.
- Refunded orders.
- Unconfirmed large orders.
- Orders that have reached ineligible fulfilment stages.
- Orders with unsupported payment statuses.

The payment controller additionally checks whether payment
creation state and gateway references are consistent.

---

## 11. Amount Conversion

File:

```text
server/src/utils/convertToPaise.js
```

Razorpay expects integer amounts in the smallest currency unit.

For INR:

```text
INR 450.00 = 45000 paise
INR 9000.00 = 900000 paise
```

The backend converts the stored order total to paise and
validates that the converted amount is a positive safe integer.

The client cannot specify the final payable amount.

---

## 12. Atomic Razorpay Order Creation

File:

```text
server/src/controllers/paymentController.js
```

Before contacting Razorpay, the controller atomically reserves
the payment creation operation using MongoDB findOneAndUpdate.

The reservation includes:

- Current order status.
- Current payment status.
- Current payment creation state.
- Order amount.
- Customer ownership.
- A unique creation operation ID.

Only the request that successfully acquires the reservation
is allowed to create a new Razorpay order.

Concurrent requests cannot independently reserve another
operation for the same idle order.

If the gateway outcome becomes uncertain, the order requires
reconciliation instead of automatically creating another
gateway order.

---

## 13. Razorpay Order Reuse and Failed-payment Retry

Files:

```text
server/src/utils/validateRazorpayOrder.js
server/src/utils/getPaymentRetryEligibility.js
```

Existing Razorpay orders are retrieved from the gateway.

The backend validates:

- Razorpay order ID.
- Internal order receipt.
- Amount.
- Currency.
- Gateway order status.
- Amount already paid.
- Outstanding amount.
- Previous payment attempts.

A previous attempt that is authorized, captured, refunded,
inconsistent or unresolved prevents a blind retry.

A validated failed attempt can be retried using the existing
Razorpay order.

An arbitrary time-based expiry is not used to replace an
existing gateway order.

---

## 14. Payment Verification

The backend validates the Razorpay payment signature using
HMAC-SHA256 and a timing-safe comparison.

It subsequently retrieves the payment and order from Razorpay.

The payment must:

- Belong to the expected gateway order.
- Match the stored full amount.
- Use INR.
- Be captured.
- Have no refunded amount.

The gateway order must be fully paid with zero amount due.

After these checks, the backend atomically records:

```javascript
{
  paymentStatus: "Paid",
  paymentVerifiedAt: new Date(),
  razorpayPaymentId: "pay_example"
}
```

Repeated verification cannot overwrite the original verified
payment with a different payment ID.

---

## 15. Payment Webhook

Files:

```text
server/src/app.js
server/src/controllers/webhookController.js
server/src/utils/validateWebhookSignature.js
```

Endpoint:

```http
POST /api/payments/webhook
```

The webhook route receives the original raw request body
before Express JSON parsing.

The Razorpay webhook signature is verified before processing
the payload.

Supported events include:

- payment.captured
- order.paid
- refund.created
- refund.processed
- refund.failed

The webhook handler independently retrieves the relevant
gateway information before changing payment or refund state.

Duplicate processing preserves the original verification and
refund completion timestamps.

Public delivery from Razorpay to the deployed backend must
still be verified during deployment.

---

## 16. Administrator Payment Controls

File:

```text
server/src/controllers/orderController.js
```

Normal orders require verified full payment before confirmation.

Large orders may be confirmed before payment.

All orders require verified full payment before preparation.

Manual changes to Paid and Refunded through the old payment
status endpoint are disabled.

The existing order-status transition validator remains active.

Orders with unresolved refund operations cannot proceed into
payment-dependent fulfilment stages.

---

## 17. Unpaid-order Cancellation

An administrator can directly cancel an eligible unpaid order
when no gateway payment creation has been initiated.

Such cancellation does not initiate a refund.

Example:

```javascript
{
  status: "Cancelled",
  paymentStatus: "Pending",
  razorpayOrderId: ""
}
```

The payment remains Pending because no money was collected.

An existing unresolved Razorpay order or payment must be
reviewed before cancellation.

---

## 18. Refund Lifecycle

File:

```text
server/src/constants/refundStatus.js
```

| State | Meaning |
|---|---|
| idle | No refund requested |
| creating | Refund operation atomically reserved |
| pending | Awaiting gateway confirmation |
| processed | Full refund verified |
| failed | Gateway reports failure; review required |
| reconciliation_required | Refund outcome requires investigation |

Refund state is tracked separately from payment status.

---

## 19. Refund Schema

Important refund-related order fields:

```javascript
{
  refundStatus,
  refundOperationId,
  razorpayRefundId,
  refundAmountInPaise,
  refundReason,
  refundPreviousOrderStatus,
  refundRequestedBy,
  refundRequestedAt,
  refundProcessedAt
}
```

These fields retain the history of the refund operation,
including the administrator who requested it.

---

## 20. Refund Eligibility

File:

```text
server/src/utils/refundPolicy.js
```

Refund eligibility requires:

- A verified captured payment.
- A valid Razorpay payment and order reference.
- An eligible order status.
- No existing refund operation.
- An administrator-provided reason.
- Explicit exceptional approval if preparation has started.

Only full refunds are supported in Version 1.

---

## 21. Atomic Cancellation and Refund Reservation

File:

```text
server/src/controllers/refundController.js
```

The controller first verifies the original captured payment
against Razorpay.

It then atomically performs:

```text
Order status -> Cancelled
Refund status -> creating
Reserve refund operation ID
Store full refund amount
Store administrator and reason
```

This prevents concurrent payment-dependent fulfilment and
additional refund reservations.

The Razorpay request includes the reserved operation identifier
as the refund receipt and idempotency key.

The application does not blindly submit another refund after
an uncertain response.

---

## 22. Refund Confirmation

The application validates the Razorpay refund response:

- Refund ID.
- Original payment ID.
- Refund receipt.
- Currency.
- Full refund amount.
- Gateway refund status.

Payment status changes to Refunded only when Razorpay confirms
the processed refund and the original payment reports a full
refunded amount.

```javascript
{
  status: "Cancelled",
  paymentStatus: "Refunded",
  refundStatus: "processed",
  refundProcessedAt: new Date()
}
```

Pending or uncertain refund outcomes retain the appropriate
review or processing state.

A failed refund does not automatically restart order
preparation.

---

## 23. Refund Reconciliation

If a refund remains pending or the request outcome is uncertain,
the administrator can refresh its refund status.

The backend retrieves the known refund from Razorpay.

If the refund ID was not persisted, the backend attempts to
identify the refund through the reserved receipt.

If the refund cannot be uniquely identified, manual review
is required.

Externally initiated refunds are flagged for review rather
than silently modifying the application state.

---

## 24. API Reference

### Customer payment endpoints

| Method | Endpoint | Authentication |
|---|---|---|
| POST | /api/payments/create-order | Customer ownership |
| POST | /api/payments/verify | Customer ownership |
| GET | /api/orders/:orderId | Customer ownership |

### Admin endpoints

| Method | Endpoint | Authentication |
|---|---|---|
| PATCH | /api/admin/orders/:orderId/status | Admin only |
| POST | /api/admin/orders/:orderId/cancel-and-refund | Admin only |
| POST | /api/admin/orders/:orderId/refund-status | Admin only |

### Webhook endpoint

| Method | Endpoint | Authentication |
|---|---|---|
| POST | /api/payments/webhook | Webhook signature |

The obsolete manual payment-status update endpoint rejects
manual updates.

---

## 25. Example Request and Response

### Create Razorpay order

```http
POST /api/payments/create-order
```

```json
{
  "orderId": "ORD-000020"
}
```

The response provides the Razorpay order ID, server-controlled
amount, currency and public Razorpay Key ID.

### Cancel and request full refund

```http
POST /api/admin/orders/ORD-000020/cancel-and-refund
```

```json
{
  "reason": "Administrator-approved cancellation",
  "exceptionApproved": true
}
```

The client does not send a refund amount.

The controller calculates the entire refundable amount from
the order stored in MongoDB.

---

## 26. Customer Frontend

Files:

```text
client/src/lib/api/payment.js
client/src/app/checkout/page.js
client/src/app/orders/[orderId]/page.js
client/src/components/orders/OrderPayment.jsx
```

Features:

- Redirect from checkout to order details.
- Pay Now button for eligible orders.
- Razorpay Standard Checkout.
- Payment dismissal handling.
- Failed payment handling.
- Backend verification.
- Payment status refresh.
- Large-order confirmation message.
- Verified payment information.
- Refund information.
- No Pay Now button for refunded or cancelled orders.

The frontend only reports verified payment success after
receiving backend confirmation.

---

## 27. Administrator Frontend

Files:

```text
client/src/lib/api/refund.js
client/src/app/admin/orders/[orderId]/page.js
client/src/components/admin/orders/AdminRefundPanel.jsx
```

Features:

- Read-only payment status.
- Verified payment timestamp.
- Eligible order-status transitions.
- Cancel and Refund action.
- Refund reason.
- Exceptional approval checkbox during preparation.
- Refund amount.
- Refund status refresh.
- Gateway refund reference.
- Refund completion timestamp.

The frontend improves usability, but backend authorization
and eligibility checks remain authoritative.

---

## 28. Security Controls

- JWT-cookie authentication for protected endpoints.
- Admin-only refund operations.
- Customer order ownership validation.
- Server-side amount calculation.
- HMAC signature validation.
- Timing-safe payment signature comparison.
- Raw webhook body verification.
- Independent gateway verification.
- Atomic payment and refund reservations.
- Refund-specific idempotency key.
- Unique gateway reference indexes.
- Reconciliation state for uncertain outcomes.
- Manual payment-status updates disabled.
- Razorpay secrets stored only on the backend.

Payment and refund creation are restricted to Test Mode in
the current implementation.

---

## 29. Automated Tests

Test command:

```powershell
node --test server/tests/*.test.js
```

| Test file | Cases |
|---|---|
| convertToPaise.test.js | 17 |
| getPaymentRetryEligibility.test.js | 21 |
| paymentEligibility.test.js | 14 |
| refundPolicy.test.js | 22 |
| validateCapturedPayment.test.js | 16 |
| validateRazorpayOrder.test.js | 12 |
| validateWebhookSignature.test.js | 10 |
| Total | 112 |

Result recorded during development:

```text
Tests: 112
Passed: 112
Failed: 0
Skipped: 0
```

---

## 30. Integration Test Results

| Scenario | Result |
|---|---|
| Concurrent payment creation requests | Passed |
| Exactly one gateway order created | Passed |
| Normal-order payment of INR 450 | Passed |
| Large-order payment approval | Passed |
| Large-order payment of INR 9000 | Passed |
| Failed payment followed by successful retry | Passed |
| Invalid payment signature rejected | Passed |
| Invalid webhook signature rejected | Passed |
| Valid locally signed payment webhook accepted | Passed |
| Duplicate payment webhook replay | Passed |
| Payment verification timestamp preserved | Passed |
| Unpaid preparation blocked | Passed |
| Paid normal order moved to Preparing | Passed |
| Paid large order moved to Preparing | Passed |
| Exceptional paid-order cancellation | Passed |
| Full test refund of INR 450 | Passed |
| Refund status reconciliation | Passed |
| Exactly one gateway refund confirmed | Passed |
| Duplicate refund webhook replay | Passed |
| Refund completion timestamp preserved | Passed |
| Customer refund display | Passed |
| Unpaid-order cancellation | Passed |

The webhook tests used locally generated signed requests
and actual Razorpay Test Mode gateway records.

The tests did not establish successful live webhook delivery
from Razorpay to the public production backend.

---

## 31. Environment Variables

Backend configuration:

```dotenv
RAZORPAY_KEY_ID=your_test_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

These are placeholders.

Actual credentials and MongoDB connection strings must never
be committed to GitHub.

The frontend receives the public Razorpay Key ID through the
payment creation API. It does not receive the Key Secret.

---

## 32. Current Limitations and Deployment Checklist

Before enabling real customer payments:

- Configure the authorized Razorpay business account.
- Separate test and production payment environments.
- Use HTTPS and production-safe cookie settings.
- Configure restricted production CORS origins.
- Configure Razorpay payment capture settings.
- Register the deployed payment and refund webhook endpoint.
- Verify actual gateway webhook delivery.
- Verify all required MongoDB indexes.
- Review legacy test orders and unresolved payment operations.
- Implement or document administrative reconciliation procedures.
- Test refund authorization and refund concurrency in staging.
- Complete production build and end-to-end smoke tests.

Version 1 intentionally excludes partial refunds, automatic
customer cancellation and automatic resubmission of uncertain
refund operations.

---

## 33. Phase Completion

Implementation status:

```text
PAYMENT AND REFUND IMPLEMENTATION COMPLETE IN TEST MODE
```

The core workflows have been tested using Razorpay simulated
transactions.

Production payment activation remains subject to deployment
configuration, security review and public webhook verification.

Next development phase:

```text
Admin Dashboard and Navigation
```
