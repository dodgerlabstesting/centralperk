# ☕ Central Perk - Cafe Ordering & Management System  

Welcome to **Central Perk**, an **Online QR-Based Ordering and Order Management System** for a modern café experience!  
This is a **full-stack web application**, fully responsive and optimized for mobile, built with love at **DodgerLabs** ❤️🔥.  

---

## 🚀 Project Overview

The goal of **Central Perk** is to simplify the café ordering experience by allowing customers to:
- **Scan a QR code** at their table and order. 
- **Browse the menu**, customize orders, and place them online.
- Track order status in real-time. 
- Make **secure payments** seamlessly.
- otp verification and admin logins and barista login and signups.
-  security checks and data validations for pages.
-  View specific products.
-  Whatsapp notifications.

For café staff: 
- Manage incoming orders from a **centralized dashboard**. 
- Update order status and notify customers. 
- Track analytics and performance metrics.

---

## 🖥️ Tech Stack

### **Frontend** 
- **React.js + Vite** (Fast development & optimized builds)  
- **Tailwind CSS** (Responsive UI with modern design) 
- **React Router** (Smooth navigation between pages) 
- **Framer Motion** (Animations for better UX)  

### **Backend** *(Planned for later)*  
- **Node.js + Express.js** (REST API) 
- **MongoDB** (Database for orders, menu, and user details)  

### **Other Tools**  
- **QR Code Generator** (Dynamic QR codes for tables)  
- **Payment Gateway Integration** (Stripe/Razorpay)  
- **Authentication** (JWT-based login for staff/admin)  

---

## ✅ Features  

### **For Customers**  
✔ Scan QR Code to access menu  
✔ Browse categories & items  
✔ Add to cart & customize orders  
✔ Real-time order tracking  
✔ Secure online payment  
✔ Terms and conditions 

### **For Admin/Staff**  
✔ Manage orders in real-time  
✔ Update order statuses (Pending, Preparing, Ready, Delivered)  
✔ Manage menu items dynamically  
✔ View analytics dashboard  

---

## 📂 Project Structure  

Central-Perk/
├── public/ # Static files (images, logos)
├── src/
│ ├── assets/ # Images, icons
│ ├── components/ # Reusable UI components
│ ├── pages/ # Main pages (Home, Menu, Cart, Dashboard)
│ ├── context/ # State management (Cart, Orders)
│ ├── App.jsx # Main App entry
│ └── main.jsx # React DOM entry
├── package.json # Dependencies
└── README.md


---

## 🎨 UI Design  

- **Landing Page**  
  - Background: Iconic **Friends Café** image  
  - Logo: **Central Perk**  
  - CTA: **“Get Started”** button → Redirects to Menu page  
  - Footer: *Created with ❤️ in DodgerLabs*  

---

## 🗂️ Full Project Layout & Development Plan

### **Project Folder Structure**

```
central-perk/
├── public/                # Static files (images, logos, manifest)
│   ├── favicon.ico
│   ├── logo.png
│   └── qr-sample.png
├── src/
│   ├── assets/            # Images, icons, SVGs
│   ├── components/        # Reusable UI components (Navbar, Button, Card, etc.)
│   ├── pages/             # Main pages (Home, Menu, Cart, Dashboard, Login)
│   ├── context/           # React Contexts (CartContext, OrderContext, AuthContext)
│   ├── hooks/             # Custom React hooks (useCart, useOrders, etc.)
│   ├── utils/             # Utility functions (API calls, helpers)
│   ├── services/          # API service modules (menuService, orderService)
│   ├── App.jsx            # Main App component
│   └── main.jsx           # React DOM entry point
├── backend/               # (Planned) Node.js/Express backend
│   ├── models/            # Mongoose models (Order, MenuItem, User)
│   ├── routes/            # Express routes (orders, menu, auth)
│   ├── controllers/       # Route controllers
│   ├── middleware/        # Auth, error handling
│   ├── config/            # DB and server config
│   └── server.js          # Express app entry
├── .env                   # Environment variables
├── package.json           # Project dependencies
└── README.md              # Project documentation
```

---

### **Development Plan & Milestones**

#### **Phase 1: Frontend MVP**
- [x] Set up React + Vite project
- [x] Implement responsive UI with Tailwind CSS
- [x] Create core pages: Home, Menu, Cart
- [x] Add QR code scanning simulation
- [x] Cart management with React Context
- [x] Basic order placement flow

#### **Phase 2: Admin/Staff Dashboard**
- [ ] Build dashboard page for order management
- [ ] Real-time order status updates (mocked)
- [ ] Menu management UI

#### **Phase 3: Backend Integration**
- [ ] Set up Node.js/Express backend
- [ ] MongoDB models for orders, menu, users
- [ ] REST API endpoints for menu, orders, authentication
- [ ] Connect frontend to backend via services

#### **Phase 4: Advanced Features**
- [ ] QR code generator for tables
- [ ] Payment gateway integration (Stripe/Razorpay)
- [ ] JWT-based authentication for staff/admin
- [ ] Analytics dashboard

#### **Phase 5: Testing & Deployment**
- [ ] Unit and integration tests (frontend & backend)
- [ ] Responsive/mobile testing
- [ ] Deployment (Vercel/Netlify for frontend, Render/Heroku for backend)

---

## 🏁 Frontend Implementation: Getting Started

### **Step 1: Project Initialization**
- Create the project using Vite:
  ```
  npm create vite@latest central-perk -- --template react
  cd central-perk
  npm install
  ```
- Install Tailwind CSS:
  ```
  npm install -D tailwindcss postcss autoprefixer
  npx tailwindcss init -p
  ```
- Configure Tailwind in `tailwind.config.js` and add directives to `src/index.css`.

### **Step 2: Folder Structure Setup**
- Create folders inside `src/`:
  - `assets/`
  - `components/`
  - `pages/`
  - `context/`
  - `hooks/`
  - `utils/`
  - `services/`

### **Step 3: Key Files & Components**
- `App.jsx`: Main app layout, routing.
- `main.jsx`: React DOM entry.
- `components/Navbar.jsx`: Navigation bar.
- `components/Footer.jsx`: Footer.
- `components/MenuItemCard.jsx`: Menu item display.
- `pages/Home.jsx`: Landing page.
- `pages/Menu.jsx`: Menu browsing.
- `pages/Cart.jsx`: Cart and order customization.
- `pages/Dashboard.jsx`: Staff/admin dashboard (stub for now).
- `context/CartContext.jsx`: Cart state management.
- `context/OrderContext.jsx`: Order state management.

### **Step 4: Routing**
- Install React Router:
  ```
  npm install react-router-dom
  ```
- Set up routes in `App.jsx` for Home, Menu, Cart, Dashboard.

### **Step 5: UI & State**
- Use Tailwind classes for layout and styling.
- Implement CartContext for cart operations.
- Mock menu data in `assets/menu.json` or as a JS object.

---

*Begin by scaffolding the above structure and creating placeholder components/pages. Next, implement the Home, Menu, and Cart pages with basic navigation and state management.*

## ▶️ How to Run the App

1. **Install dependencies**  
   In the project root, run:
   ```
   npm install
   ```

2. **Start the development server**  
   ```
   npm run dev
   ```

3. **Open in browser**  
   Visit [http://localhost:5173](http://localhost:5173) (or the URL shown in your terminal).

4. **Make changes**  
   Edit files in `src/` and see live updates.

---

### **Contribution & Contact**

Feel free to open issues or submit PRs!  
Contact: [DodgerLabs](mailto:dodgerlabs@example.com)

---


# centralperk
