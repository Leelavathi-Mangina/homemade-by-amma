# Phase 8 - Admin Dashboard and Navigation

## 1. Objective

Provide the business owner with a centralized interface for
monitoring orders, verified payments, refunds, products and
categories.

The dashboard is accessible from desktop and mobile navigation.

## 2. Architecture

Admin Dashboard
    -> Dashboard API client
    -> Protected Express endpoint
    -> Dashboard controller
    -> MongoDB models
    -> Statistics utility
    -> JSON response

## 3. Backend implementation

### Endpoint

GET /api/admin/dashboard/stats

The endpoint uses the existing authentication and authorization
middleware:

- protect
- adminOnly

The original dashboard endpoint is retained for compatibility.

### Middleware authorization

| User | Result |
|---|---|
| Authenticated admin | 200 OK |
| Authenticated customer | 403 Forbidden |
| Unauthenticated visitor | 401 Unauthorized |

The response uses Cache-Control: no-store.

### Files

- server/src/controllers/dashboardController.js
- server/src/utils/dashboardStats.js
- server/src/routes/adminRoutes.js
- server/tests/dashboardStats.test.js

## 4. Order statistics

The dashboard calculates:

- Total orders
- Pending orders
- Confirmed orders
- Preparing orders
- Ready for delivery
- Out for delivery
- Delivered orders
- Cancelled orders
- Large orders
- Large orders awaiting confirmation

An order with multiple large-order items is counted only once
as a large order.

## 5. Payment statistics

Financial calculations use integer paise through the existing
convertToPaise utility.

Payments require local verification evidence, including:

- A valid gateway order identifier
- A valid gateway payment identifier
- Completed payment creation state
- Payment verification timestamp
- Valid order amount

Historical records marked Paid without verification evidence
are excluded from financial totals.

## 6. Refund statistics

A completed full refund requires:

- Verified original payment
- Refunded payment status
- Processed refund status
- Gateway refund identifier
- Refund processing timestamp
- Refund amount matching the verified original payment

Net verified payments are calculated as:

    Verified payments received - Confirmed completed refunds

Pending refunds are not deducted until processed.

The amount is not a profit calculation or bank settlement balance.

## 7. Payment reconciliation

The dashboard flags orders requiring reconciliation and records
with incomplete payment or refund evidence.

These flags must be investigated rather than resolved by manually
marking payments successful.

Dashboard statistics reflect stored verification evidence and do
not perform a new gateway reconciliation on every request.

## 8. Product and category statistics

The endpoint calculates:

- Total products
- Products marked available
- Active categories

Product availability counts represent the product's availability
flag, independently of category activation.

## 9. Recent orders

The latest five orders are returned in descending creation order.

Each record contains:

- Order ID
- Order status
- Payment status
- Order amount
- Preferred delivery date
- Large-order indicator

The dashboard does not return gateway identifiers, payment
signatures, customer contact details or authentication secrets.

## 10. Frontend implementation

Dashboard route:

    /admin

Frontend files:

- client/src/app/admin/page.js
- client/src/components/admin/DashboardGrid.jsx
- client/src/lib/api/dashboard.js

Features:

- Responsive statistics cards
- Payment and refund overview
- Order overview
- Recent orders table
- Refresh action
- Loading and error states
- Management links

The existing dashboard card component is reused.

## 11. Admin navigation

Admin profile actions:

- Admin Dashboard
- Manage Orders
- Manage Products
- Manage Categories
- Logout

A direct dashboard link is provided in desktop navigation.

The unfinished Customers management route has been removed from
the dashboard until that feature is implemented.

## 12. Customer navigation

Customer profile actions remain:

- My Orders
- My Cart
- Logout

Customer-facing order management remains separate from admin
order management.

## 13. Mobile navigation

The mobile menu is authentication-aware and role-aware.

Guests have Login and Cart links.

Customers have access to their profile, orders and cart.

Admins have access to the dashboard and management routes.

Authenticated users can log out.

Navigation selection closes the mobile menu.

## 14. Automated testing

All 120 backend tests passed, including eight new dashboard
statistics tests covering:

- Empty database totals
- Verified captured payments
- Confirmed full refunds
- Unverified historical payments
- Unverified refunds
- Pending refunds
- Multiple large items in one order
- Reconciliation-required records

## 15. Local integration test results

Test database snapshot: December 27, 2026.

| Metric | Observed value |
|---|---:|
| Total orders | 20 |
| Pending orders | 13 |
| Preparing orders | 1 |
| Delivered orders | 3 |
| Cancelled orders | 3 |
| Large orders | 4 |
| Large orders awaiting confirmation | 2 |
| Verified payments | 2 |
| Completed refunds | 1 |
| Orders requiring review | 16 |
| Verified payments received | INR 9,450 |
| Confirmed refunds | INR 450 |
| Net verified payments | INR 9,000 |
| Total products | 2 |
| Active categories | 5 |

These figures are from test transactions, not actual business
revenue.

Authorization tests:

- Admin request: PASS
- Customer request blocked: PASS
- Unauthenticated request blocked: PASS

## 16. Manual verification checklist

- Dashboard loads for an admin account
- Refresh reloads statistics
- Recent order links navigate correctly
- Management cards navigate correctly
- Admin profile displays admin actions
- Customer profile displays customer actions
- Mobile menu displays role-specific links
- Selecting a mobile link closes the menu
- Logout functions correctly

## 17. Version 1 limitations

Statistics are calculated from selected order records and are
suitable for the current small database.

Future improvements may include MongoDB aggregation,
date-range filtering, advanced analytics, pagination and
customer management.

## 18. Deployment prerequisites

Before live operation:

- Configure production environment variables
- Configure allowed frontend origins
- Review authentication and cookie settings
- Separate test data from real business transactions
- Verify public Razorpay webhook delivery
- Complete payment activation and security review

## 19. Next phase

Phase 9 - Deployment Configuration and Production Readiness
