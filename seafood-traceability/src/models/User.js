const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    full_name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    
    // ĐÂY LÀ DÒNG QUAN TRỌNG NHẤT
    role: { 
        type: String, 
        enum: ['ADMIN', 'FISHERMAN', 'INSPECTOR', 'CUSTOMER', 'FARMER', 'PROCESSOR', 'DISTRIBUTOR'], 
        default: 'CUSTOMER' 
    },
    
    is_active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);