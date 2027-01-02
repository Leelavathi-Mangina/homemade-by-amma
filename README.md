# Homemade by Amma

A full-stack e-commerce application developed for my mother's homemade food business, designed to simplify bulk food ordering for family celebrations, festivals and special occasions.

**Live Demo:** [homemade-by-amma-demo.vercel.app](https://homemade-by-amma-demo.vercel.app/)

## Problem Statement

Traditional homemade food businesses often manage orders, quantities, delivery dates and payments manually.

Homemade by Amma provides a digital platform for managing these operations while supporting freshly prepared food based on customer orders.

## Key Features

### Customer
- Browse products and categories.
- Register and log in securely.
- Manage a persistent shopping cart.
- Select quantities and preferred delivery dates.
- Submit large orders for approval.
- Place orders and view order history.
- Complete Razorpay test payments.

### Administration
- Manage products, categories and availability.
- Configure product quantities and ordering rules.
- Manage product images using Cloudinary.
- Review large-order requests.
- Manage orders, payment statuses and refunds.

### Security and Reliability
- JWT authentication and role-based access control.
- HTTP-only cookies and password hashing.
- Server-side validation and price calculation.
- Razorpay signature verification and webhook handling.
- Atomic database updates and refund idempotency.
- Centralized error handling and rate limiting.
- Separate demo and development environments.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React.js, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, HTTP-only cookies, bcrypt |
| Payments | Razorpay (Test Mode) |
| Image Storage | Cloudinary |
| Deployment | Vercel, Render |

## Architecture

The application separates the frontend, backend and database into independent layers.

```text
Next.js Frontend
        |
   REST APIs
        |
Node.js / Express.js
        |
     MongoDB
```

The backend handles authentication, business rules, payment verification and database operations. Razorpay and Cloudinary provide payment and image storage integrations.

## Project Structure

```text
homemade-by-amma/
├── client/     # Next.js frontend
├── server/     # Express.js backend
├── docs/       # Technical documentation
└── README.md
```

## Local Development

### Prerequisites

- Node.js and npm
- MongoDB database
- Razorpay test account
- Cloudinary account

Clone the repository:

```bash
git clone https://github.com/Leelavathi-Mangina/homemade-by-amma.git
cd homemade-by-amma
```

Install dependencies:

```bash
npm --prefix client install
npm --prefix server install
```

Configure the required environment variables using the [Deployment Guide](docs/deployment-guide.md) as a reference.

Never commit actual credentials or environment secrets.

Start the backend:

```bash
npm --prefix server run dev
```

Start the frontend in a separate terminal:

```bash
npm --prefix client run dev
```

## Testing and Verification

The application includes automated tests and portfolio demo verification covering key business rules, payment workflows and application reliability.

See the [Portfolio Demo Verification Report](docs/portfolio-demo-verification.md) for verified results and known limitations.

## Documentation

- [System Architecture](docs/architecture.md)
- [Frontend Architecture](docs/frontend-architecture.md)
- [API Documentation](docs/api-docs.md)
- [Deployment Guide](docs/deployment-guide.md)
- [Portfolio Demo Verification](docs/portfolio-demo-verification.md)

## Project Status

Feature-frozen portfolio demonstration (v1.0.0-demo).

The deployed application uses fictional customer information and Razorpay test payments. It does not accept or fulfil real commercial orders.

## Author

Mangina Leelavathi Satya Krishna Priya

Developed for my mother's homemade food business.
