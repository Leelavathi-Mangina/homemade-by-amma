# Phase 9 - Deployment Configuration and Production Readiness

## Objective

Prepare Homemade by Amma for an isolated, non-commercial
portfolio demo deployment before the future business launch.

## Completed Implementation

- Environment-based backend configuration.
- Next.js API proxy configuration.
- Production authentication cookie configuration.
- Authentication input validation.
- Password hashing and authentication rate limiting.
- Restricted frontend origin configuration.
- Sanitized backend error responses.
- Admin order pagination, search, sorting and filters.
- Separate demo database.
- Restricted demo database user.
- Secure demo administrator provisioning.
- Portfolio demo notice and search engine indexing controls.
- Next.js production rendering corrections.

## Database Isolation

Development database: homemade_by_amma

Demo database: homemade_by_amma_demo

The demo database user is restricted to the demo database.

Verification:
- Demo database connection: PASS
- Demo database read access: PASS
- Development database access denied: PASS
- Demo administrator creation: PASS

Both databases currently share an Atlas cluster.

## Validation Results

- Automated backend tests: 164 passed, 0 failed.
- Next.js production compilation: PASS.
- Static page generation: 19/19.
- Environment files excluded from Git.

## Planned Deployment Architecture

- Frontend: Next.js on Vercel.
- Backend: Node.js and Express on Render.
- Database: MongoDB Atlas.
- Images: Cloudinary.
- Payments: Razorpay test mode.

## Required Configuration

Frontend:
- BACKEND_ORIGIN
- NEXT_PUBLIC_DEMO_MODE

Backend:
- NODE_ENV
- FRONTEND_ORIGIN
- MONGODB_URI
- EXPECTED_DATABASE_NAME
- JWT_SECRET
- TRUST_PROXY_HOPS
- RAZORPAY_KEY_ID
- RAZORPAY_KEY_SECRET
- RAZORPAY_WEBHOOK_SECRET
- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET

Credentials must not be committed to Git.

## Deployment Status

Local production build completed successfully.

Pending:
- Render backend deployment.
- Vercel frontend deployment.
- Public Razorpay test webhook configuration.
- Demo catalogue setup.
- Public end-to-end verification.

## Future Business Launch

The portfolio demo does not accept real payments or
fulfil actual customer orders.

Before commercial launch, configure the business merchant
account, production database, suitable hosting, business
policies, regulatory requirements, backups and operational
security controls.
