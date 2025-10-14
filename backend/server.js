const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
require('dotenv').config();

const app = express();


// Increase max listeners
require('events').EventEmitter.defaultMaxListeners = 15;

// Middleware
app.use(cors({
  origin: 'http://localhost:5173', // Vite's default port
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const farmerRoutes = require('./routes/farmerRoutes');
const collectorRoutes = require('./routes/collectorRoutes');
const salesRepRoutes = require('./routes/salesRepRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const shopRoutes = require('./routes/shopRoutes');
const productRoutes = require("./routes/productRoutes");
const inventoryLogRoutes = require('./routes/inventoryLogRoutes');

app.use('/api/orders', orderRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/farmer', farmerRoutes);
app.use('/api/collector', collectorRoutes);
app.use('/api/salesrep', salesRepRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/shops', shopRoutes);
app.use("/api/products", productRoutes);
app.use('/api/inventory-logs', inventoryLogRoutes);

// Error handling middleware
const errorMiddleware = require('./middlewares/errorMiddleware');
app.use(errorMiddleware);

// ===== Admin seeding (realistic email) =====
const User = require('./models/User');

async function seedAdmin() {
  const ADMIN_NAME = 'System Admin';
  const ADMIN_EMAIL = 'pamudithajayasena@gmail.com';
  const ADMIN_PASSWORD = 'Pamuditha@123';

  try {
    let user = await User.findOne({ email: ADMIN_EMAIL });

    if (!user) {
      // Create with PLAINTEXT password; pre('save') in the model will hash once.
      user = new User({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD, // plain text; model will hash
        role: 'admin',
        isActive: true,
      });
      await user.save();

      console.log(`[seedAdmin] Admin user created:
  Email: ${ADMIN_EMAIL}
  Password: ${ADMIN_PASSWORD}`);
      return;
    }

    // If user exists, ensure admin role/active and reset password (hashed by pre('save'))
    user.name = ADMIN_NAME;
    user.role = 'admin';
    user.isActive = true;
    user.password = ADMIN_PASSWORD; // plain text; model will hash on save
    await user.save();

    console.log(`[seedAdmin] Admin existed; password reset and role ensured:
  Email: ${ADMIN_EMAIL}
  Password: ${ADMIN_PASSWORD}`);
  } catch (err) {
    console.error('[seedAdmin] Failed to seed admin:', err);
  }
}
// Database connection and server start
const PORT = process.env.PORT || 5000;

const startServer = async (port = PORT) => {
  try {
    await connectDB();
    
    const server = app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.log(`Port ${port} is already in use. Trying ${port + 1}...`);
        server.close();
        startServer(port + 1);
      } else {
        console.error('Server error:', error);
        process.exit(1);
      }
    });

  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();