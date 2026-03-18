const express = require('express');
const router = express.Router();

// 1. Import các Controller
const authController = require('../controllers/authController');
const batchController = require('../controllers/batchController');
const adminController = require('../controllers/adminController');
const farmController = require('../controllers/farmController');

// 2. Import Middleware
const { verifyToken, checkRole } = require('../middlewares/authMiddleware');
const { upload } = require('../middlewares/uploadMiddleware');

// ==========================================
// 3. PUBLIC ROUTES (Mọi người đều truy cập được)
// ==========================================
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/store/products', batchController.getApprovedBatches); // Hiện hàng lên Siêu thị
router.get('/batch/qr/:qr_code', batchController.getByQR);         // Quét QR truy xuất

// ==========================================
// 4. FARMER & FISHERMAN (Ngư dân & Trang trại)
// ==========================================
// Đăng lô hàng đánh bắt (1 ảnh)
router.post('/batch', verifyToken, checkRole(['FISHERMAN']), upload.single('image'), batchController.createBatch);

// Đăng lô hàng trang trại (1 video + nhiều ảnh)
router.post('/farm/create', verifyToken, checkRole(['FARMER']), upload.fields([
    { name: 'video', maxCount: 1 }, 
    { name: 'images', maxCount: 5 }
]), farmController.createFarmBatch);

// Xem lịch sử (Cấp quyền cho cả 2 vai trò và Distributor để xem nguồn gốc)
router.get('/batch/my', verifyToken, checkRole(['FISHERMAN', 'FARMER', 'DISTRIBUTOR']), batchController.getMyBatches);

// Xóa bản ghi lỗi (Chỉ khi bị Cán bộ từ chối - REJECTED)
router.delete('/batch/:id', verifyToken, checkRole(['FISHERMAN', 'FARMER']), batchController.deleteBatch);

// ==========================================
// 5. INSPECTOR (Cán bộ kiểm định)
// ==========================================
router.get('/batch/pending', verifyToken, checkRole(['INSPECTOR']), batchController.getPendingBatches);
router.post('/batch/:id/approve', verifyToken, checkRole(['INSPECTOR']), batchController.approveBatch);
router.post('/batch/:id/reject', verifyToken, checkRole(['INSPECTOR']), batchController.rejectBatch);
router.get('/batch/inspector-log', verifyToken, checkRole(['INSPECTOR']), batchController.getInspectorHistory);
router.put('/batch/:id/remove', verifyToken, checkRole(['INSPECTOR']), batchController.removeProduct);

// ==========================================
// 6. PROCESSOR (Nhà máy chế biến)
// ==========================================
router.get('/batch/for-processing', verifyToken, checkRole(['PROCESSOR']), batchController.getForProcessing);

// Cập nhật thông số (Dùng fields vì có cả Video và Ảnh bao bì)
router.put('/batch/:id/process-update', verifyToken, checkRole(['PROCESSOR']), upload.fields([
    { name: 'video', maxCount: 1 }, 
    { name: 'images', maxCount: 5 }
]), batchController.updateProcessingData);

router.post('/batch/:id/processor-approve', verifyToken, checkRole(['PROCESSOR']), batchController.processorFinalApprove);

// ==========================================
// 7. DISTRIBUTOR (Nhà phân phối / Tổng kho)
// ==========================================
router.get('/batch/for-distribution', verifyToken, checkRole(['DISTRIBUTOR']), batchController.getForDistribution);
router.get('/batch/distributor-history', verifyToken, checkRole(['DISTRIBUTOR']), batchController.getDistributorHistory);
router.put('/batch/:id/distribute', verifyToken, checkRole(['DISTRIBUTOR']), batchController.distributeBatch);

// ==========================================
// 8. ADMIN (Quản trị viên tối cao)
// ==========================================
router.get('/admin/activities', verifyToken, checkRole(['ADMIN']), adminController.getInspectorActivity);
router.get('/admin/all-products', verifyToken, checkRole(['ADMIN']), adminController.getAllProducts);
router.get('/admin/users', verifyToken, checkRole(['ADMIN']), adminController.getAllUsers);
router.post('/admin/create-user', verifyToken, checkRole(['ADMIN']), adminController.adminCreateUser);
router.put('/admin/users/:id/status', verifyToken, checkRole(['ADMIN']), adminController.toggleUserStatus);

module.exports = router;