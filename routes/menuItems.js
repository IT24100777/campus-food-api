const express = require('express');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

// POST /menu-items - Create single menu item
router.post('/', async (req, res) => {
    try {
        const menuItem = new MenuItem(req.body);
        const savedItem = await menuItem.save();
        res.status(201).json(savedItem);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// POST /menu-items/bulk - Create multiple menu items
router.post('/bulk', async (req, res) => {
    try {
        console.log('Received body:', req.body); // Debug log
        
        const menuItems = req.body;
        
        // Check if it's an array
        if (!Array.isArray(menuItems)) {
            return res.status(400).json({ 
                error: 'Request body must be an array of menu items',
                received: typeof menuItems 
            });
        }
        
        // Check if array is empty
        if (menuItems.length === 0) {
            return res.status(400).json({ error: 'Array cannot be empty' });
        }
        
        // Validate each item
        for (let i = 0; i < menuItems.length; i++) {
            const item = menuItems[i];
            if (!item.name || !item.price) {
                return res.status(400).json({ 
                    error: `Item at index ${i} is missing name or price`,
                    item: item,
                    hasName: !!item.name,
                    hasPrice: !!item.price
                });
            }
        }
        
        // Insert all menu items
        const savedItems = await MenuItem.insertMany(menuItems);
        
        res.status(201).json({
            message: `Successfully added ${savedItems.length} menu items`,
            items: savedItems
        });
    } catch (error) {
        console.error('Bulk insert error:', error);
        res.status(400).json({ error: error.message });
    }
});

// GET /menu-items - List all menu items
router.get('/', async (req, res) => {
    try {
        const items = await MenuItem.find().sort({ createdAt: -1 });
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /menu-items/search - Search menu items
router.get('/search', async (req, res) => {
    try {
        const { name, category } = req.query;
        const filter = {};
        
        if (name) {
            filter.name = { $regex: name, $options: 'i' };
        }
        if (category) {
            filter.category = category;
        }
        
        const items = await MenuItem.find(filter).sort({ name: 1 });
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;