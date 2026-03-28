const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Import routes
const studentRoutes = require('./routes/students');
const menuItemRoutes = require('./routes/menuItems');
const orderRoutes = require('./routes/orders');
const analyticsRoutes = require('./routes/analytics');

const app = express();
const PORT = 3000; // You can use 3000 or any port you prefer

// Middleware - these run for every request
app.use(cors());              // Allow requests from any domain
app.use(express.json());      // Parse JSON request bodies

// Root route to test if server is working
app.get('/', (req, res) => {
    res.json({ message: 'Campus Food API is running!' });
});

// Mount routes - this connects the route files to URLs
app.use('/students', studentRoutes);        // Students endpoints
app.use('/menu-items', menuItemRoutes);     // Menu items endpoints
app.use('/orders', orderRoutes);            // Orders endpoints
app.use('/analytics', analyticsRoutes);     // Analytics endpoints

// MongoDB connection string
// If using local MongoDB: mongodb://localhost:27017/campus-food
// If using MongoDB Atlas, use the provided URL
const MONGODB_URI = 'mongodb://localhost:27017/campus-food';

// Connect to MongoDB and start server
mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('Connected to MongoDB successfully!');
        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB connection error:', error);
    });