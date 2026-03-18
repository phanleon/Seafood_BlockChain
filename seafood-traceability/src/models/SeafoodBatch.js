const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema({
    // --- 1. THÔNG TIN KHỞI TẠO (Ngư dân / Trang trại) ---
    fisherman_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product_name: { type: String, required: true },
    category: { type: String, enum: ['Tôm', 'Cua', 'Cá', 'Mực', 'Hàu', 'Sò', 'Bạch Tuộc', 'Tổng hợp'], default: 'Cá' },
    quantity: { type: Number, required: true }, // Khối lượng gốc
    unit: { type: String, enum: ['kg', 'g'], default: 'kg' }, 
    catch_location: { type: String, required: true }, 
    catch_time: { type: Date, required: true },
    image_url: { type: String }, // Ảnh gốc từ tàu/trại
    video_url: { type: String},

    // --- 2. KẾT QUẢ KIỂM NGHIỆM LÝ HÓA (Inspector điền) ---
    test_results: {
        protein: { type: String, default: 'KPH' },
        lipid: { type: String, default: 'KPH' },
        bacteria: { type: String, default: 'KPH' },
        antibiotics: { type: String, default: 'Không phát hiện' },
        conclusion: { type: String, default: 'Đạt chuẩn vệ sinh ATTP' }
    },

    // --- 3. THÔNG TIN CHẾ BIẾN (Processor - Yêu cầu 2 & 4) ---
    processor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    processed_at: { type: Date },
    processor_weight: { type: Number }, // Trọng lượng sau khi chế biến/lọc bỏ xương vỏ
    processor_price: { type: Number },  // Giá mới sau khi chế biến
    processor_video: { type: String },  // Video quay cảnh đóng gói
    processor_images: [{ type: String }], // Hình ảnh bao bì/nhãn mác
    processor_document_url: { type: String }, // Chứng nhận của nhà máy
    approval_document_url: { type: String },    // PDF của Cán bộ (Mộc đỏ)
processor_document_url: { type: String },   // PDF của Nhà máy (Mộc vuông)
distributor_document_url: { type: String }, 
    // Trạng thái nội bộ nhà máy (Yêu cầu 3 & 5)
    processor_status: { 
        type: String, 
        enum: ['RECEIVED', 'PROCESSING', 'COMPLETED'], 
        default: 'RECEIVED' 
    },

    // --- 4. TRẠNG THÁI CHUỖI CUNG ỨNG TỔNG THỂ ---
    status: { 
        type: String, 
        enum: ['PENDING', 'APPROVED', 'REJECTED', 'PROCESSED', 'DISTRIBUTED', 'REMOVED'], 
        default: 'PENDING' 
    },
    destination: { type: String, enum: ['STORE', 'EXPORT', 'RETAILER', 'NONE'], default: 'NONE' },

    // --- 5. THÔNG TIN KIỂM ĐỊNH & PHÂN PHỐI ---
    approved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approved_at: { type: Date },
    approval_document_url: { type: String }, 
    distributor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    distributed_at: { type: Date },
    price: { type: Number, default: 0 }, // Giá bán lẻ cuối cùng (Distributor quyết định)

    // --- 6. DỮ LIỆU BLOCKCHAIN ---
    blockchain_hash: { type: String }, 
    qr_code: { type: String, unique: true, sparse: true },
    is_locked: { type: Boolean, default: false } 
    
}, { timestamps: true });

module.exports = mongoose.model('SeafoodBatch', batchSchema);