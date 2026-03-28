const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

// GET /analytics/total-spent/:studentId
// Calculate total amount a student has spent
router.get('/total-spent/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        
        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({ error: 'Invalid student ID' });
        }
        
        const result = await Order.aggregate([
            {
                $match: { student: new mongoose.Types.ObjectId(studentId) }
            },
            {
                $group: {
                    _id: '$student',
                    totalSpent: { $sum: '$totalPrice' }
                }
            }
        ]);
        
        const totalSpent = result.length > 0 ? result[0].totalSpent : 0;
        
        res.json({
            studentId,
            totalSpent
        });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /analytics/top-menu-items?limit=5
// Get most popular menu items
router.get('/top-menu-items', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;
        
        const result = await Order.aggregate([
            { $unwind: '$items' },  // Split each order into individual items
            {
                $group: {
                    _id: '$items.menuItem',
                    totalQuantity: { $sum: '$items.quantity' }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: limit }
        ]);
        
        // Fetch menu item details for the results
        const menuItemIds = result.map(r => r._id);
        const menuItems = await MenuItem.find({
            '_id': { $in: menuItemIds }
        });
        
        // Combine menu item details with quantities
        const menuItemMap = {};
        menuItems.forEach(item => {
            menuItemMap[item._id] = item;
        });
        
        const topItems = result.map(r => ({
            menuItem: menuItemMap[r._id],
            totalQuantity: r.totalQuantity
        }));
        
        res.json(topItems);
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /analytics/daily-orders
// Get number of orders per day
router.get('/daily-orders', async (req, res) => {
    try {
        const result = await Order.aggregate([
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
                    },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }  // Sort by date ascending
        ]);
        
        const dailyOrders = result.map(r => ({
            date: r._id,
            orderCount: r.orderCount
        }));
        
        res.json(dailyOrders);
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;