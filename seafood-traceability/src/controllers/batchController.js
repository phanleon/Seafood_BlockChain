const SeafoodBatch = require('../models/SeafoodBatch');
const User = require('../models/User');
const qrService = require('../services/qrService');
const hashService = require('../services/hashService');
const pdfService = require('../services/pdfService');
const blockchainService = require('../services/blockchainService');

// 1. TẠO LÔ HÀNG (FISHERMAN)
exports.createBatch = async (req, res) => {
    try {
        const { product_name, category, quantity, unit, catch_location, catch_time, farm_name } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
        if (!imageUrl) return res.status(400).json({ error: "Vui lòng cung cấp hình ảnh minh chứng!" });

        const batch = new SeafoodBatch({
            product_name, category, quantity, unit, 
            catch_location: catch_location || farm_name, 
            catch_time: catch_time || new Date(),
            image_url: imageUrl,
            fisherman_id: req.user.id,
            status: 'PENDING',
            processor_status: 'RECEIVED' 
        });
        const dataHash = hashService.generateHash({ product_name, quantity, fisherman: req.user.id });
        const txHash = await blockchainService.recordStep(batch._id, "ĐÁNH BẮT", dataHash);
        batch.tx_id = txHash;
        await batch.save();

        const io = req.app.get('io');
        if (io) io.emit('new_pending_batch', await SeafoodBatch.findById(batch._id).populate('fisherman_id', 'full_name role'));
        res.status(201).json(batch);
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 2. XÓA LÔ HÀNG (SỬA LỖI DÒNG 38 TRONG API.JS)
exports.deleteBatch = async (req, res) => {
    try {
        const batch = await SeafoodBatch.findById(req.params.id);
        if (!batch) return res.status(404).json({ error: "Không tìm thấy" });
        await SeafoodBatch.findByIdAndDelete(req.params.id);
        res.json({ message: "Xóa thành công bản ghi lỗi" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 3. DUYỆT KIỂM ĐỊNH (INSPECTOR)
exports.approveBatch = async (req, res) => {
    try {
        const { id } = req.params;
        let { price, test_results } = req.body; 
        if (price && typeof price === 'string') price = price.replace(/\./g, '').replace(/,/g, '');
        const finalPrice = Number(price) || 0;

        let batch = await SeafoodBatch.findById(id).populate('fisherman_id');
        const inspector = await User.findById(req.user.id);
        
        const dataHash = hashService.generateHash({ id, test_results, price: finalPrice });
        await blockchainService.recordStep(id, "KIỂM ĐỊNH", dataHash);

        const qrCode = `QR-${batch._id.toString().substring(18)}-${Date.now()}`;
        const qrLink = `http://localhost:3001/track/${qrCode}`;
        const qrPath = await qrService.generateQRCode(qrLink, qrCode);
        const pdfPath = await pdfService.generateTestReportPDF({ ...batch._doc, test_results, price: finalPrice, inspector }, dataHash, qrPath, `REPORT-${batch._id}`);

        batch.status = 'APPROVED'; batch.test_results = test_results; batch.price = finalPrice;
        batch.approved_by = req.user.id; batch.approved_at = new Date();
        batch.qr_code = qrCode; batch.blockchain_hash = dataHash; batch.approval_document_url = pdfPath;
        await batch.save();

        const io = req.app.get('io');
        if (io) io.emit('new_approved_for_processor', batch);
        res.json({ message: "Duyệt thành công & Chuyển sang Nhà máy!", batch });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 4. CẬP NHẬT CHẾ BIẾN (PROCESSOR)
exports.updateProcessingData = async (req, res) => {
    try {
        const { id } = req.params;
        let { processor_price, processor_weight } = req.body;
        if (processor_price && typeof processor_price === 'string') processor_price = processor_price.replace(/\./g, '').replace(/,/g, '');
        
        await SeafoodBatch.findByIdAndUpdate(id, {
            processor_price: Number(processor_price),
            processor_weight: Number(processor_weight),
            processor_status: 'PROCESSING'
        });
        res.json({ message: "Đã cập nhật dây chuyền sản xuất!" });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 5. DUYỆT NHÀ MÁY XUẤT XƯỞNG (PROCESSOR)
exports.processorFinalApprove = async (req, res) => {
    try {
        const batch = await SeafoodBatch.findById(req.params.id).populate('fisherman_id').populate('approved_by');
        const dataHash = hashService.generateHash({ id: batch._id, weight: batch.processor_weight, price: batch.processor_price });
        await blockchainService.recordStep(batch._id, "ĐÓNG GÓI", dataHash);
        
        const pdfPath = await pdfService.generateProcessorPDF(batch, dataHash, `PROC-${batch._id}`);
        batch.status = 'PROCESSED'; batch.processor_status = 'COMPLETED';
        batch.processor_id = req.user.id; batch.processed_at = new Date();
        batch.processor_document_url = pdfPath;
        await batch.save();

        const io = req.app.get('io');
        if (io) io.emit('new_processed_for_distributor', batch);
        res.json({ message: "Đã ký duyệt xuất xưởng!", batch });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 6. PHÂN PHỐI THỊ TRƯỜNG (DISTRIBUTOR)
exports.distributeBatch = async (req, res) => {
    try {
        const { id } = req.params;
        const { destination } = req.body;
        const batch = await SeafoodBatch.findById(id).populate('fisherman_id').populate('approved_by').populate('processor_id');
        
        const dataHash = hashService.generateHash({ id, destination, price: batch.processor_price });
        await blockchainService.recordStep(id, `PHÂN PHỐI ${destination}`, dataHash);
        
        const pdfPath = await pdfService.generateDistributorPDF(batch, dataHash, `FINAL-${id}`, destination);
        
        batch.price = batch.processor_price; batch.destination = destination;
        batch.status = 'DISTRIBUTED'; batch.distributor_id = req.user.id;
        batch.distributed_at = new Date(); batch.distributor_document_url = pdfPath;
        batch.is_locked = true; 
        await batch.save();

        const io = req.app.get('io');
        if (io && destination === 'STORE') {
            const fullData = await SeafoodBatch.findById(id).populate('fisherman_id', 'full_name').populate('approved_by', 'full_name');
            io.emit('new_product_ready', fullData);
        }
        res.json({ message: "Phân phối thành công!", batch });
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// --- CÁC HÀM GET DANH SÁCH ---
exports.getApprovedBatches = async (req, res) => {
    const products = await SeafoodBatch.find({ status: 'DISTRIBUTED', destination: 'STORE' }).populate('fisherman_id', 'full_name').populate('approved_by', 'full_name').sort({ distributed_at: -1 });
    res.json(products);
};
exports.getPendingBatches = async (req, res) => {
    const batches = await SeafoodBatch.find({ status: 'PENDING' }).populate('fisherman_id', 'full_name role email').sort({ createdAt: -1 });
    res.json(batches);
};
exports.getForProcessing = async (req, res) => {
    const batches = await SeafoodBatch.find({ status: 'APPROVED', processor_status: { $ne: 'COMPLETED' } }).populate('fisherman_id', 'full_name');
    res.json(batches);
};
exports.getForDistribution = async (req, res) => {
    const batches = await SeafoodBatch.find({ status: 'PROCESSED' }).populate('fisherman_id', 'full_name');
    res.json(batches);
};
exports.getMyBatches = async (req, res) => {
    const batches = await SeafoodBatch.find({ fisherman_id: req.user.id }).sort({ createdAt: -1 });
    res.json(batches);
};
exports.getInspectorHistory = async (req, res) => {
    const history = await SeafoodBatch.find({ approved_by: req.user.id }).populate('fisherman_id', 'full_name role').sort({ approved_at: -1 });
    res.json(history);
};
exports.getDistributorHistory = async (req, res) => {
    const history = await SeafoodBatch.find({ distributor_id: req.user.id, status: 'DISTRIBUTED' }).populate('fisherman_id', 'full_name').sort({ distributed_at: -1 });
    res.json(history);
};
exports.getByQR = async (req, res) => {
    const batch = await SeafoodBatch.findOne({ qr_code: req.params.qr_code }).populate('fisherman_id').populate('approved_by').populate('processor_id').populate('distributor_id');
    res.json(batch);
};
exports.removeProduct = async (req, res) => {
    await SeafoodBatch.findByIdAndUpdate(req.params.id, { status: 'REMOVED' });
    res.json({ message: "Gỡ thành công" });
};
exports.rejectBatch = async (req, res) => {
    await SeafoodBatch.findByIdAndUpdate(req.params.id, { status: 'REJECTED' });
    res.json({ message: "Từ chối thành công" });
};