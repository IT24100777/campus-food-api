const mongoose = require('mongoose');

// Sub-document for each item in the order
const orderItemSchema = new mongoose.Schema({
    menuItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MenuItem',  // References the MenuItem model
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    }
}, {
    _id: false  // Don't create an ID for sub-documents
});

const orderSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',  // References the Student model
        required: true
    },
    items: {
        type: [orderItemSchema],  // Array of order items
        required: true,
        validate: {
            validator: function(items) {
                return items.length > 0;  // At least one item
            },
            message: 'Order must have at least one item'
        }
    },
    totalPrice: {
        type: Number,
        required: true,
        min: 0
    },
    status: {
        type: String,
        enum: ['PLACED', 'PREPARING', 'DELIVERED', 'CANCELLED'],
        default: 'PLACED'
    }
}, {
    timestamps: true
});

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;