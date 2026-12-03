# ✨ Sapphire Vista – Premium Restaurant Management & QR Ordering System

<p align="center">
  <img src="https://img.shields.io/badge/React-2024-blue?logo=react" />
  <img src="https://img.shields.io/badge/Node.js-Backend-green?logo=node.js" />
  <img src="https://img.shields.io/badge/Express.js-Framework-black?logo=express" />
  <img src="https://img.shields.io/badge/MongoDB-Database-green?logo=mongodb" />
  <img src="https://img.shields.io/badge/Babylon.js-3D%20Experience-orange?logo=babylondotjs" />
  <img src="https://img.shields.io/badge/Razorpay-Payments-blue" />
</p>

<p align="center">
  <strong>A Modern, Interactive and Premium Restaurant Management Experience</strong>
</p>

---

## 📌 Overview

**Sapphire Vista** is a modern full-stack restaurant management and QR-based food ordering platform designed to provide a seamless dining experience for customers and efficient restaurant operations for administrators.

The platform combines a premium restaurant website, mobile-friendly QR ordering, customer authentication, online payments, order management and an interactive 3D food mascot.

Built with a modern web technology stack, Sapphire Vista aims to bridge the gap between traditional restaurant operations and digital dining experiences.

## 🌟 Key Features

### 🛍️ Customer Experience

- Premium and responsive restaurant website.
- Interactive homepage with modern UI/UX.
- Food menu browsing and category filtering.
- Food cards with interactive hover effects.
- Shopping cart functionality.
- Customer authentication using mobile number and OTP.
- Table identification through QR codes.
- Seamless food ordering experience.
- Order tracking and order status updates.

### 📱 QR-Based Table Ordering

- QR-based restaurant menu access.
- Table identification through unique QR identifiers.
- Automatic table association during customer authentication.
- Mobile-friendly ordering experience.
- Table-associated customer orders.

### 💳 Online Payment Integration

- Razorpay payment gateway integration.
- Secure backend payment order creation.
- Server-side payment verification.
- INR-based pricing.
- Test Mode support for payment testing.

### 👨‍💼 Admin Management

- Separate administrator authentication.
- Admin dashboard.
- Food and menu management.
- Food price management.
- Category management.
- Customer order management.
- Restaurant order monitoring.

### 🤖 Interactive 3D Food Mascot

Sapphire Vista features a cute 3D food-themed mascot powered by Babylon.js.

Features include:

- Interactive 3D character.
- Animated expressions.
- Customer interaction reactions.
- Food-related animations.
- Order-status-based reactions.
- Interactive mascot experience.

### 🎨 Premium UI/UX

- Luxury dark interface.
- Obsidian black and royal gold branding.
- Futuristic Sapphire Blue accents.
- Responsive layouts.
- Smooth animations.
- Interactive hover effects.
- Modern navigation experience.
- Glassmorphism and neon-inspired visual elements.

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | User interface |
| Vite | Frontend development and build |
| React Router | Navigation |
| Tailwind CSS | Styling |
| Framer Motion | Animations |
| Lucide React | Icons |
| Babylon.js | 3D mascot |
| Axios | API communication |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | Backend framework |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcrypt | Password hashing |
| Razorpay | Payment gateway |
| MSG91 | SMS OTP integration |
| Socket.IO | Real-time communication |

### Development Tools

- Git
- GitHub
- Visual Studio Code
- Postman
- MongoDB Atlas
- Razorpay Dashboard
- MSG91 Dashboard

---

## 🏗️ Project Architecture

```text
sapphire-vista/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── scripts/
│   ├── utils/
│   ├── tests/
│   ├── .env
│   └── server.js
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── styles/
│       └── App.jsx
│
├── docs/
│
├── package.json
└── README.md
```

*The directory structure above represents the main project organization; individual filenames may vary.*

---

## 🔄 Customer Ordering Workflow

```text
       SCAN TABLE QR CODE
               |
               v
       CUSTOMER LOGIN
               |
               v
       ENTER MOBILE NUMBER
               |
               v
         OTP VERIFICATION
               |
               v
       ACCESS RESTAURANT MENU
               |
               v
         SELECT FOOD ITEMS
               |
               v
          ADD TO CART
               |
               v
            CHECKOUT
               |
               v
       RAZORPAY PAYMENT
               |
               v
       PAYMENT VERIFICATION
               |
               v
         ORDER CONFIRMED
               |
               v
       ADMIN RECEIVES ORDER
```

---

## 🎨 Brand Identity

Sapphire Vista uses a premium visual identity inspired by luxury dining and futuristic digital experiences.

| Color | Hex Code | Usage |
|---|---|---|
| Obsidian Black | `#0B0B0C` | Main background |
| Royal Gold | `#D4AF37` | Premium accents |
| Sapphire Blue | `#287BFF` | Interactive elements |
| Silver Blue | `#AFCBFF` | Navigation and text |

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB Atlas account or local MongoDB
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/Rohitkumar-72/restaurant-management-system.git
```

### 2. Navigate to Project

```bash
cd "sapphire vista"
```

### 3. Install Dependencies

Install root dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend directory.

Example configuration:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=8h

CORS_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

MSG91_AUTH_KEY=your_msg91_auth_key
MSG91_OTP_TEMPLATE_ID=your_msg91_template_id
```

Configure only the environment variables required by the corresponding integrations.

**Important:** Never upload actual credentials, API keys, database passwords or `.env` files to GitHub.

### 5. Start the Backend

Open a terminal:

```bash
cd backend
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### 6. Start the Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

## 💳 Razorpay Integration

Sapphire Vista integrates Razorpay to support online payments.

Payment workflow:

1. Customer creates an order.
2. Backend calculates the payable amount.
3. Backend creates a Razorpay payment order.
4. Customer completes payment through Razorpay Checkout.
5. Backend verifies payment details.
6. Order payment status is updated after successful verification.

The application supports Razorpay Test Mode for development and testing.

---

## 🔐 Authentication & Security

Security-related implementations include:

- Separate customer and administrator authentication.
- JWT-based authentication.
- Secure password hashing.
- HTTP-only authentication cookies.
- OTP expiration.
- OTP verification attempt limits.
- OTP resend cooldown.
- Rate limiting.
- Backend-side payment verification.
- Environment-based configuration.

---

## 🧪 Development & Testing

Recommended testing areas:

- Customer authentication.
- OTP generation and verification.
- QR-based table identification.
- Menu browsing.
- Cart operations.
- Order creation.
- Razorpay Test Mode payments.
- Admin authentication.
- Order management.
- Responsive layouts.
- 3D mascot interactions.

---

## 📸 Screenshots

Add your actual project screenshots here.

Suggested screenshots:

| Section | Screenshot |
|---|---|
| Homepage | `docs/screenshots/homepage.png` |
| Customer Menu | `docs/screenshots/menu.png` |
| Food Details | `docs/screenshots/food-details.png` |
| Customer Login | `docs/screenshots/customer-login.png` |
| Shopping Cart | `docs/screenshots/cart.png` |
| Checkout | `docs/screenshots/checkout.png` |
| Admin Dashboard | `docs/screenshots/admin-dashboard.png` |
| 3D Mascot | `docs/screenshots/mascot.png` |

---

## 🚀 Future Enhancements

Potential improvements for future development:

- Advanced restaurant analytics.
- Enhanced real-time order tracking.
- Customer loyalty and rewards.
- Restaurant inventory management.
- Advanced sales reports.
- Enhanced AI-powered customer assistance.
- Production SMS OTP delivery.
- Improved mobile ordering experience.
- Additional 3D mascot interactions.

---

## 👨‍💻 Developer

**Rohitkumar-72**

GitHub Repository:

https://github.com/Rohitkumar-72/restaurant-management-system

---

## 📄 License

This project is currently maintained as a development project.

Add an appropriate open-source license before permitting third-party reuse or redistribution.

---

<p align="center">
  <strong>✨ Sapphire Vista – Where Technology Meets the Art of Dining ✨</strong>
</p>
