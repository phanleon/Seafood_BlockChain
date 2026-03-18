const User = require('../models/User');
const SeafoodBatch = require('../models/SeafoodBatch');
const bcrypt = require('bcryptjs');

// 1. Thống kê chiến lược & Hoạt động kiểm định (Tab Giám sát)
exports.getInspectorActivity = async (req, res) => {
    try {
        // Lấy các lô hàng đã duyệt kèm thông tin Cán bộ và Ngư dân
        const activities = await SeafoodBatch.find({ status: 'APPROVED' })
            .populate('approved_by', 'full_name email')
            .populate('fisherman_id', 'full_name')
            .sort({ approved_at: -1 });

        // Thống kê số lượng cán bộ kiểm định đang hoạt động để làm Dashboard
        const stats = await User.find({ role: 'INSPECTOR', is_active: true });

        res.json({ activities, stats });
    } catch (err) {
        console.error("❌ Lỗi lấy hoạt động kiểm định:", err.message);
        res.status(500).json({ error: err.message });
    }
};

// 2. Quản lý toàn bộ sản phẩm trên hệ thống (Tab Sản phẩm)
exports.getAllProducts = async (req, res) => {
    try {
        const products = await SeafoodBatch.find()
            .populate('fisherman_id', 'full_name') // Thông tin nguồn gốc
            .populate('approved_by', 'full_name')  // Thông tin kiểm định
            .populate('processor_id', 'full_name') // Thông tin nhà máy
            .populate('distributor_id', 'full_name') // Thông tin tổng kho
            .sort({ createdAt: -1 });
        res.json(products);
    } catch (err) {
        console.error("❌ Lỗi lấy danh sách sản phẩm:", err.message);
        res.status(500).json({ error: err.message });
    }
};

// 3. Quản lý nhân sự toàn hệ thống (Tab Nhân sự)
exports.getAllUsers = async (req, res) => {
    try {
        // Lấy tất cả người dùng, trừ mật khẩu, sắp xếp mới nhất lên đầu
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        console.error("❌ Lỗi lấy danh sách nhân sự:", err.message);
        res.status(500).json({ error: err.message });
    }
};

// 4. Admin cấp tài khoản trực tiếp (Hỗ trợ tất cả các Role)
exports.adminCreateUser = async (req, res) => {
    try {
        const { full_name, email, password, role } = req.body;
        
        // Log để kiểm tra dữ liệu gửi từ Dashboard
        console.log("📥 Admin đang cấp quyền cho:", { full_name, email, role });

        if (!full_name || !email || !password || !role) {
            return res.status(400).json({ error: "Vui lòng điền đầy đủ các trường thông tin!" });
        }

        // Kiểm tra email đã tồn tại chưa
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "Email này đã được cấp tài khoản trước đó!" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ 
            full_name, 
            email, 
            password: hashedPassword, 
            role: role.toUpperCase() // Đảm bảo role luôn viết hoa
        });
        
        await newUser.save();
        res.status(201).json({ message: "Đã cấp quyền hệ thống thành công!", user: newUser });
        
    } catch (err) {
        console.log("❌ LỖI TẠO USER:", err.message);
        res.status(500).json({ error: "Lỗi hệ thống: " + err.message });
    }
};

// 5. Khóa hoặc Mở khóa tài khoản (Quyền sinh sát của Admin)
exports.toggleUserStatus = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "Không tìm thấy người dùng" });

        // Đảo ngược trạng thái hoạt động
        user.is_active = !user.is_active;
        await user.save();

        const statusLabel = user.is_active ? "Kích hoạt" : "Khóa";
        console.log(`🛡️ Admin đã ${statusLabel} tài khoản: ${user.email}`);
        
        res.json({ message: `Đã ${statusLabel} tài khoản thành công!`, is_active: user.is_active });
    } catch (err) {
        res.status(500).json({ error: "Lỗi khi cập nhật trạng thái: " + err.message });
    }
};