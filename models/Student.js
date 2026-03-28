const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,  // No two students can have the same email
        trim: true
    },
    faculty: {
        type: String,
        trim: true
    },
    year: {
        type: Number,
        min: 1,
        max: 4
    }
}, {
    timestamps: true  // Automatically adds createdAt and updatedAt fields
});

const Student = mongoose.model('Student', studentSchema);
module.exports = Student;