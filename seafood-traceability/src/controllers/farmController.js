const SeafoodBatch = require('../models/SeafoodBatch');
const blockchainService = require('../services/blockchainService');
const hashService = require('../services/hashService');

exports.createFarmBatch = async (req, res) => {
    try {
        const { product_name, quantity, unit, farm_name, catch_time } = req.body;
        
        // 1. Lấy đường dẫn Video (1 file)
        const videoUrl = req.files['video'] ? `/uploads/${req.files['video'][0].filename}` : null;
        
        // 2. Lấy đường dẫn nhiều Ảnh (nhiều file)
        const imageUrls = req.files['images'] ? req.files['images'].map(file => `/uploads/${file.filename}`) : [];

        if (!videoUrl) return res.status(400).json({ error: "Vui lòng tải lên video minh chứng!" });

        // 3. Hash dữ liệu (Bao gồm cả danh sách ảnh để khóa Blockchain)
        const dataHash = hashService.generateHash({ product_name, farm_name, videoUrl, images: imageUrls });

        // 4. Ghi Blockchain Ganache
        const txHash = await blockchainService.recordOnBlockchain(product_name, dataHash);

        const batch = new SeafoodBatch({
            ...req.body,
            fisherman_id: req.user.id,
            video_url: videoUrl,
            images: imageUrls,
            catch_location: farm_name,
            blockchain_hash: dataHash,
            tx_id: txHash,
            status: 'PENDING'
        });

        await batch.save();
        res.status(201).json({ message: "Dữ liệu & Hình ảnh đã được khóa vào Blockchain!", txHash });
    } catch (err) { res.status(500).json({ error: err.message }); }
};