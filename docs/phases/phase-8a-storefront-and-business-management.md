# Phase 8A - Storefront Improvements and Business Management

## 1. Objective

Improve Homemade by Amma for practical business operations
before deployment.

This phase focuses on authentic storefront content, responsive
product presentation, business contact management, customer
enquiries and secure administrator provisioning.

## 2. Storefront Improvements

### Authentic Content

Removed sample customer testimonials from the homepage.

Only genuine customer testimonials should be published in future.

### Responsive Product Images

Updated product image containers to preserve the complete
photograph using object-contain and a consistent aspect ratio.

This prevents important portions of product photographs
from being cropped on smaller screens.

### Homepage Photograph

Introduced an administrator-managed homepage photograph.

Administrators can upload or remove the displayed photograph
without modifying frontend source code.

Cloudinary is used for image storage.

## 3. Business Settings

### Administrator Page

Route:

    /admin/settings

Administrators can configure:

- Business phone number
- Business email address
- WhatsApp number
- Business location
- Homepage photograph

Settings are stored in MongoDB using the BusinessSettings model.

Public storefront components retrieve business settings through
the API.

### Contact Integration

The contact page and footer display the configured information.

Supported external communication links:

- tel: for telephone calls
- mailto: for email
- wa.me for WhatsApp conversations

WhatsApp links open a conversation but do not automatically
send messages.

No paid messaging API is required for this click-to-chat feature.

Business owners can update contact details without redeploying
the application.

## 4. Enquiry Management

### Customer Enquiry Form

Customers can submit enquiries without creating an account.

Supported fields:

- Full name
- Indian mobile number
- Optional email address
- Optional product or occasion
- Enquiry message

The backend validates and normalizes submitted information.

Client-supplied administrative fields and status values are ignored.

### Enquiry Lifecycle

    New
      |
    Contacted
      |
    Resolved

Administrators manually manage enquiry status.

Enquiries do not create orders or initiate payments.

### Administrator Inbox

Route:

    /admin/enquiries

Supported functionality:

- View customer enquiries
- Paginated enquiry listing
- Telephone contact
- Email contact
- WhatsApp contact
- Update enquiry status
- Refresh enquiries

### API Endpoints

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/enquiries | Public |
| GET | /api/enquiries | Admin only |
| PATCH | /api/enquiries/:id/status | Admin only |

Public enquiry submissions are limited to ten requests
per fifteen minutes per client IP using express-rate-limit.

Production proxy configuration and durable rate limiting
remain subjects for deployment review.

## 5. Secure Administrator Provisioning

Script:

    server/scripts/createAdmin.js

Administrator accounts are created through a private
database provisioning procedure.

The script:

- Reads local database configuration
- Validates the target development database
- Validates administrator details
- Rejects duplicate email addresses
- Hashes passwords using bcrypt with work factor twelve
- Requires a minimum password length of fifteen characters
- Enforces the bcrypt password byte limit
- Creates accounts with the administrator role

Passwords are supplied privately through standard input.

Public registration does not provide administrator role selection.

The existing login mechanism is shared by customers
and administrators.

The backend enforces administrative authorization.

The new administrator was created and login was tested
in the development environment.

Production administrators require separate provisioning
against the production database.

## 6. Role-Based Navigation

Administrator dashboard links include:

- Orders
- Products
- Categories
- Customer Enquiries
- Business Settings

Administrator profile quick actions and mobile navigation
include shortcuts to enquiry management and business settings.

Customer navigation continues to provide customer-specific
actions.

Desktop navigation remains visible on larger screens.

Hamburger navigation is used on smaller screens.

## 7. Testing

### Automated Tests

Verified backend test results:

- Total tests: 142
- Passed: 142
- Failed: 0

Coverage includes:

- Existing payment and refund validation
- Payment retry eligibility
- Webhook signatures
- Dashboard statistics
- Business settings validation
- Image signature validation
- Enquiry input validation

### Manual Integration Tests

Verified:

- Business contact settings
- WhatsApp click-to-chat
- Responsive product image presentation
- Customer enquiry submission
- Administrator enquiry access
- Administrator enquiry status update
- Unauthenticated enquiry access rejected with HTTP 401
- Customer enquiry-list access rejected with HTTP 403
- New administrator login

## 8. Business Scope

Version 1 supports a single-business storefront
for homemade products.

Potential future extensions:

- Multiple home-based producers
- Producer assignment and quality control
- Food and non-food product categories
- Genuine customer reviews
- Separate administrator permissions
- Automated customer notifications
- Advanced delivery management

These extensions are not required for the current deployment.

## 9. Production Readiness

Before real commercial operation, review:

- Separate production database and test data isolation
- Production administrator provisioning
- Administrator MFA and login security
- Privacy policy and enquiry data retention
- Secure environment variables
- HTTPS and authentication cookies
- Production CORS and proxy configuration
- Real product names, photographs and pricing
- Applicable food-business registration and compliance
- Razorpay merchant account ownership and activation
- Payment and refund webhook verification

Current payment testing uses Razorpay test mode.

Successful local testing does not independently establish
production security or authorization to accept live payments.

## 10. Next Phase

Phase 9 - Deployment Configuration and Production Readiness.
