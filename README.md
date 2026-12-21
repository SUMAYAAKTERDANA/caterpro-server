# CaterPro – Catering Service Management Platform (Server)

## Project Purpose
CaterPro is an online catering service management platform that connects customers with professional catering businesses. This is the **backend API** that handles authentication, catering packages, bookings, payments, AI assistance, and dashboard analytics.

## Live URL
- **API Base URL:** https://caterpro-server.onrender.com
- **Frontend URL:** https://caterpro-client.vercel.app

## Key Features
- 🔐 JWT Authentication & Role-Based Authorization (Admin, Manager, Customer)
- 📦 RESTful APIs for Packages, Categories, Bookings, Users
- 💳 Stripe Payment Integration (Pay-after-service completion model)
- 🤖 Gemini AI Catering Assistant (package recommendations)
- 📊 MongoDB Aggregation Pipelines for Dashboard Analytics
- 🔒 Secure Middleware for Protected Routes
- 🧾 Transaction Management with unique Transaction IDs
- ⚡ Server-side price validation & booking calculation

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB + Mongoose
- **Authentication:** JWT + bcryptjs
- **Payment:** Stripe
- **AI:** Google Generative AI (Gemini)
- **Others:** cors, dotenv, cookie-parser, uuid

## npm Packages Used

| Package | Purpose |
|---------|---------|
| `express` | Web framework |
| `mongoose` | MongoDB ODM |
| `cors` | Cross-origin resource sharing |
| `dotenv` | Environment variables |
| `bcryptjs` | Password hashing |
| `jsonwebtoken` | JWT authentication |
| `cookie-parser` | Cookie handling |
| `stripe` | Payment gateway |
| `@google/generative-ai` | Gemini AI integration |
| `uuid` | Unique transaction IDs |
| `nodemon` | Dev auto-restart (devDependency) |

