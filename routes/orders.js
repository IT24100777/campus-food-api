const express = require('express');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

// Helper function to calculate total price
async function calculateTotalPrice(items) {
    // Extract all menu item IDs from the items array
    const menuItemIds = items.map(item => item.menuItem);
    
    // Fetch all menu items from database
    const menuItems = await MenuItem.find({ '_id': { $in: menuItemIds } });
    
    // Create a map of ID to price for quick lookup
    const priceMap = {};
    menuItems.forEach(item => {
        priceMap[item._id] = item.price;
    });
    
    // Calculate total price
    let total = 0;
    for (const item of items) {
        const price = priceMap[item.menuItem];
        if (!price) {
            throw new Error(`Menu item ${item.menuItem} not found`);
        }
        total += price * item.quantity;
    }
    
    return total;
}

// POST /orders - Create single order
router.post('/', async (req, res) => {
    try {
        const { student, items } = req.body;
        
        if (!student) {
            return res.status(400).json({ error: 'Student ID is required' });
        }
        if (!items || items.length === 0) {
            return res.status(400).json({ error: 'At least one item is required' });
        }
        
        // Calculate total price
        const totalPrice = await calculateTotalPrice(items);
        
        // Create new order
        const order = new Order({
            student,
            items,
            totalPrice,
            status: 'PLACED'
        });
        
        const savedOrder = await order.save();
        
        // Populate references and return
        const populatedOrder = await Order.findById(savedOrder._id)
            .populate('student')
            .populate('items.menuItem');
        
        res.status(201).json(populatedOrder);
        
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// POST /orders/bulk - Create multiple orders at once
router.post('/bulk', async (req, res) => {
    try {
        console.log('Received bulk orders request');
        console.log('Body:', JSON.stringify(req.body, null, 2));
        
        const orders = req.body;
        
        // Check if it's an array
        if (!Array.isArray(orders)) {
            return res.status(400).json({ 
                error: 'Request body must be an array of orders',
                received: typeof orders 
            });
        }
        
        // Check if array is empty
        if (orders.length === 0) {
            return res.status(400).json({ error: 'Array cannot be empty' });
        }
        
        // Process each order
        const savedOrders = [];
        const errors = [];
        
        for (let i = 0; i < orders.length; i++) {
            try {
                const orderData = orders[i];
                const { student, items } = orderData;
                
                // Validate required fields
                if (!student) {
                    errors.push({ index: i, error: 'Student ID is required' });
                    continue;
                }
                if (!items || items.length === 0) {
                    errors.push({ index: i, error: 'At least one item is required' });
                    continue;
                }
                
                // Calculate total price
                const totalPrice = await calculateTotalPrice(items);
                
                // Create order
                const order = new Order({
                    student,
                    items,
                    totalPrice,
                    status: orderData.status || 'PLACED'
                });
                
                const savedOrder = await order.save();
                
                // Populate the order
                const populatedOrder = await Order.findById(savedOrder._id)
                    .populate('student')
                    .populate('items.menuItem');
                
                savedOrders.push(populatedOrder);
                
                console.log(`✓ Order ${i + 1} created successfully`);
                
            } catch (error) {
                console.error(`✗ Error creating order ${i + 1}:`, error.message);
                errors.push({ index: i, error: error.message });
            }
        }
        
        // Return response
        res.status(201).json({
            message: `Successfully added ${savedOrders.length} out of ${orders.length} orders`,
            totalRequested: orders.length,
            totalAdded: savedOrders.length,
            orders: savedOrders,
            errors: errors.length > 0 ? errors : undefined
        });
        
    } catch (error) {
        console.error('Bulk order error:', error);
        res.status(400).json({ error: error.message });
    }
});

// GET /orders - List orders with pagination
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        
        // Get paginated orders
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('student')
            .populate('items.menuItem');
        
        // Get total count for pagination
        const totalOrders = await Order.countDocuments();
        
        res.json({
            orders,
            pagination: {
                page,
                limit,
                totalPages: Math.ceil(totalOrders / limit),
                totalOrders
            }
        });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /orders/:id - Get order by ID
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('student')
            .populate('items.menuItem');
        
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        res.json(order);
        
    } catch (error) {
        res.status(400).json({ error: 'Invalid order ID' });
    }
});

// PATCH /orders/:id/status - Update order status
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = ['PLACED', 'PREPARING', 'DELIVERED', 'CANCELLED'];
        
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        
        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        ).populate('student')
         .populate('items.menuItem');
        
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        res.json(order);
        
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE /orders/:id - Delete order
router.delete('/:id', async (req, res) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);
        
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        res.json({ message: 'Order deleted successfully' });
        
    } catch (error) {
        res.status(400).json({ error: 'Invalid order ID' });
    }
});

module.exports = router;