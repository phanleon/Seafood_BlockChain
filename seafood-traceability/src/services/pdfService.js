const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// ============================================================
// HÀM TRỢ GIÚP: VẼ DÃY MỘC XÁC THỰC CẠNH NHAU (Luxury Trust)
// ============================================================
const drawTrustChain = (doc, publicPath, batch, isProcessorStep = false) => {
    const startY = 650; // Vị trí chiều cao của dãy mộc
    const stampWidth = 100;
    const gap = 50;

    // 1. Vị trí mộc Cán bộ (Luôn có)
    const inspectorX = isProcessorStep ? 300 : 420; // Nếu là chặng nhà máy thì đẩy sang trái để nhường chỗ
    const inspectorStamp = path.join(publicPath, 'images/stamp.png');
    
    if (fs.existsSync(inspectorStamp)) {
        doc.image(inspectorStamp, inspectorX, startY, { width: stampWidth });
        doc.fillColor('#ef4444').fontSize(8).text('KIỂM ĐỊNH QUỐC GIA', inspectorX, startY - 10, { width: stampWidth, align: 'center' });
        doc.fillColor('#000').text(new Date(batch.approved_at).toLocaleDateString('vi-VN'), inspectorX, startY + 85, { width: stampWidth, align: 'center' });
    }

    // 2. Vị trí mộc Nhà máy (Chỉ hiện ở chặng Nhà máy)
    if (isProcessorStep) {
        const processorX = 430;
        const procStamp = path.join(publicPath, 'images/processor_stamp.png');
        if (fs.existsSync(procStamp)) {
            doc.image(procStamp, processorX, startY, { width: stampWidth });
            doc.fillColor('#334155').fontSize(8).text('XÁC NHẬN NHÀ MÁY', processorX, startY - 10, { width: stampWidth, align: 'center' });
            doc.fillColor('#000').text(new Date().toLocaleDateString('vi-VN'), processorX, startY + 85, { width: stampWidth, align: 'center' });
        }
    }
};

// ============================================================
// HÀM 1: PHIẾU KIỂM NGHIỆM NIFC (DÀNH CHO CÁN BỘ)
// ============================================================
exports.generateTestReportPDF = (batch, hash, qrPath, fileName) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 40 });
            const publicPath = path.join(__dirname, '../../public');
            const pdfFileName = `/pdfs/${fileName}.pdf`;
            const fullPdfPath = path.join(publicPath, pdfFileName);
            const fontPath = path.join(__dirname, '../../fonts/ARIAL.TTF');
            const fontBoldPath = path.join(__dirname, '../../fonts/ARIALBD.TTF');

            if (fs.existsSync(fontPath)) doc.font(fontPath);
            const stream = fs.createWriteStream(fullPdfPath);
            doc.pipe(stream);

            // HEADER & QR
            const qrFullPath = path.join(publicPath, qrPath);
            if (fs.existsSync(qrFullPath)) doc.image(qrFullPath, 45, 45, { width: 75 });
            doc.fillColor('#1e3a8a').fontSize(11).text('BỘ Y TẾ', 140, 45, { align: 'center', width: 400 });
            doc.fontSize(10).text('VIỆN KIỂM NGHIỆM AN TOÀN VỆ SINH THỰC PHẨM QUỐC GIA', { align: 'center', width: 400 });
            doc.moveDown(0.5);
            if (fs.existsSync(fontBoldPath)) doc.font(fontBoldPath);
            doc.fillColor('#000').fontSize(16).text('PHIẾU KẾT QUẢ KIỂM NGHIỆM', { align: 'center', width: 400 });
            
            // NỘI DUNG CHỮ
            if (fs.existsSync(fontPath)) doc.font(fontPath);
            doc.fontSize(11).moveDown(3);
            doc.text(`Tên mẫu: ${batch.product_name}`, 50);
            doc.text(`Mã số mẫu: ${batch._id.toString().toUpperCase()}`);
            doc.text(`Nguồn gốc: ${batch.catch_location}`);
            doc.moveDown();

            // BẢNG CHỈ TIÊU
            const tableTop = doc.y;
            doc.rect(45, tableTop, 505, 25).fill('#f1f5f9').stroke('#cbd5e1');
            doc.fillColor('#000').fontSize(10).text('Chỉ tiêu kiểm nghiệm', 55, tableTop + 8);
            doc.text('Kết quả', 450, tableTop + 8);
            
            let rowY = tableTop + 25;
            const row = (l, r) => {
                doc.rect(45, rowY, 505, 25).stroke('#cbd5e1');
                doc.text(l, 55, rowY + 8); doc.text(r, 450, rowY + 8);
                rowY += 25;
            };
            row('Hàm lượng Protein (g/100g)', batch.test_results?.protein || '16.0');
            row('Hàm lượng Lipid (g/100g)', batch.test_results?.lipid || '27.1');
            row('Trạng thái vi sinh', batch.test_results?.bacteria || 'Âm tính');

            doc.moveDown(2).fontSize(12).text(`KẾT LUẬN: ${batch.test_results?.conclusion}`, { bold: true });

            // VẼ MỘC (CHẶNG 1)
            drawTrustChain(doc, publicPath, batch, false);

            doc.fontSize(7).fillColor('#94a3b8').text(`Security Hash: ${hash}`, 45, 800);
            doc.end();
            stream.on('finish', () => resolve(pdfFileName));
        } catch (error) { reject(error); }
    });
};

// ============================================================
// HÀM 2: CHỨNG NHẬN XUẤT XƯỞNG (DÀNH CHO NHÀ MÁY)
// ============================================================
exports.generateProcessorPDF = (batch, hash, fileName) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 40 });
            const publicPath = path.join(__dirname, '../../public');
            const pdfFileName = `/pdfs/${fileName}.pdf`;
            const fullPdfPath = path.join(publicPath, pdfFileName);
            const fontPath = path.join(__dirname, '../../fonts/ARIAL.TTF');
            const fontBoldPath = path.join(__dirname, '../../fonts/ARIALBD.TTF');

            if (fs.existsSync(fontPath)) doc.font(fontPath);
            const stream = fs.createWriteStream(fullPdfPath);
            doc.pipe(stream);

            // HEADER NHÀ MÁY
            doc.fillColor('#334155').fontSize(22);
            if (fs.existsSync(fontBoldPath)) doc.font(fontBoldPath);
            doc.text('NHÀ MÁY CHẾ BIẾN HẢI SẢN FRESH', { align: 'center' });
            doc.fontSize(10).fillColor('#64748b').text('CERTIFICATE OF PROCESSING & PACKAGING', { align: 'center' });
            doc.moveDown(2);

            // NỘI DUNG BIẾN ĐỔI GIÁ TRỊ
            if (fs.existsSync(fontPath)) doc.font(fontPath);
            doc.fillColor('#000').fontSize(12);
            doc.text(`Sản phẩm thành phẩm: ${batch.product_name}`, 50);
            doc.text(`Mã truy xuất nguồn gốc: ${batch._id.toString().toUpperCase()}`);
            doc.moveDown();

            // KHUNG THÔNG SỐ (Luxury Box)
            const boxY = doc.y;
            doc.rect(45, boxY, 505, 80).fill('#f8fafc').stroke('#e2e8f0');
            doc.fillColor('#475569').fontSize(10).text('THÔNG SỐ SAU CHẾ BIẾN', 60, boxY + 10);
            doc.fillColor('#0284c7').fontSize(14).text(`CÂN NẶNG THỰC TẾ: ${batch.processor_weight} ${batch.unit}`, 60, boxY + 30, { bold: true });
            doc.fillColor('#ef4444').fontSize(14).text(`GIÁ NIÊM YẾT XUẤT XƯỞNG: ${batch.processor_price?.toLocaleString()} VNĐ`, 60, boxY + 55, { bold: true });

            // HÌNH ẢNH MINH CHỨNG (Ảnh bao bì nhà máy)
            if (batch.processor_images && batch.processor_images.length > 0) {
                const imgP = path.join(publicPath, batch.processor_images[0]);
                if (fs.existsSync(imgP)) {
                    doc.moveDown(7).fillColor('#000').fontSize(11).text('Hình ảnh minh chứng đóng gói:', { underlined: true });
                    doc.image(imgP, { fit: [280, 180], align: 'center' });
                }
            }

            // VẼ DÃY MỘC (CHẶNG 2: HIỆN 2 MỘC CẠNH NHAU)
            drawTrustChain(doc, publicPath, batch, true);

            doc.fontSize(7).fillColor('#94a3b8').text(`Blockchain Process Hash: ${hash}`, 45, 800);
            doc.end();
            stream.on('finish', () => resolve(pdfFileName));
        } catch (error) { reject(error); }
    });
};
// Trong pdfService.js
// ============================================================
// HÀM 3: GIẤY PHÉP PHÂN PHỐI TỔNG HỢP (DÀNH CHO TỔNG KHO - 3 MỘC)
// ============================================================
exports.generateDistributorPDF = (batch, hash, fileName, destination) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 40 });
            const publicPath = path.join(__dirname, '../../public');
            const pdfFileName = `/pdfs/${fileName}.pdf`;
            const fullPdfPath = path.join(publicPath, pdfFileName);
            
            const fontPath = path.join(__dirname, '../../fonts/ARIAL.TTF');
            const fontBoldPath = path.join(__dirname, '../../fonts/ARIALBD.TTF');

            const stream = fs.createWriteStream(fullPdfPath);
            if (fs.existsSync(fontPath)) doc.font(fontPath);
            doc.pipe(stream);

            // --- 1. HEADER CHUYÊN NGHIỆP (GIỐNG MẪU 1) ---
            doc.fillColor('#1e3a8a').fontSize(12).text('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { align: 'center' });
            doc.text('Độc lập - Tự do - Hạnh phúc', { align: 'center' });
            doc.moveDown(1);
            
            doc.fillColor('#000').fontSize(18);
            if (fs.existsSync(fontBoldPath)) doc.font(fontBoldPath);
            doc.text('GIẤY PHÉP LƯU HÀNH & TRUY XUẤT NGUỒN GỐC', { align: 'center' });
            doc.fontSize(10).text('CERTIFICATE OF ORIGIN & DISTRIBUTION', { align: 'center', italic: true });
            doc.moveDown(1);

            // --- 2. THÔNG TIN CHI TIẾT (DẠNG DANH SÁCH 1. 2. 3.) ---
            if (fs.existsSync(fontPath)) doc.font(fontPath);
            doc.fontSize(11).fillColor('#000');
            const startX = 50;
            let currentY = 140;

            doc.text(`1. Tên sản phẩm thương mại:`, startX, currentY);
            doc.text(`${batch.product_name}`, 220, currentY, { bold: true });

            doc.text(`2. Mã số truy xuất (QR):`, startX, currentY + 20);
            doc.text(`${batch.qr_code}`, 220, currentY + 20);

            doc.text(`3. Nguồn gốc khai thác:`, startX, currentY + 40);
            doc.text(`${batch.catch_location} (Bởi: ${batch.fisherman_id?.full_name})`, 220, currentY + 40);

            doc.text(`4. Cơ sở chế biến:`, startX, currentY + 60);
            doc.text(`${batch.processor_id?.full_name || 'Nhà máy SeafoodFresh'}`, 220, currentY + 60);

            doc.text(`5. Đơn vị điều phối:`, startX, currentY + 80);
            doc.text(`Tổng kho phân phối Seafood Luxury`, 220, currentY + 80);

            doc.text(`6. Thị trường chỉ định:`, startX, currentY + 100);
            doc.text(`${destination === 'STORE' ? 'HỆ THỐNG SIÊU THỊ NỘI ĐỊA' : destination}`, 220, currentY + 100, { bold: true });

            // --- 3. BẢNG TỔNG HỢP CHỈ TIÊU & THÔNG SỐ (GIỐNG MẪU 1) ---
            doc.moveDown(3);
            const tableTop = doc.y + 10;
            doc.rect(45, tableTop, 505, 25).fill('#f1f5f9').stroke('#cbd5e1');
            doc.fillColor('#000').fontSize(10);
            if (fs.existsSync(fontBoldPath)) doc.font(fontBoldPath);
            doc.text('Hạng mục kiểm soát', 55, tableTop + 8);
            doc.text('Thông số xác thực', 430, tableTop + 8);

            if (fs.existsSync(fontPath)) doc.font(fontPath);
            let rowY = tableTop + 25;
            const drawRow = (label, value) => {
                doc.rect(45, rowY, 505, 25).stroke('#cbd5e1');
                doc.fillColor('#475569').text(label, 55, rowY + 8);
                doc.fillColor('#000').text(value, 430, rowY + 8);
                rowY += 25;
            };

            drawRow('Chỉ tiêu Protein (Kiểm định chặng 1)', batch.test_results?.protein || '16.0 g/100g');
            drawRow('Trạng thái vi sinh (Kiểm định chặng 1)', batch.test_results?.bacteria || 'Đạt chuẩn');
            drawRow('Trọng lượng xuất xưởng (Chặng 2)', `${batch.processor_weight} ${batch.unit}`);
            drawRow('Giá niêm yết bán lẻ (Chặng 3)', `${batch.processor_price?.toLocaleString()} VNĐ`);

            // --- 4. HÌNH ẢNH SẢN PHẨM TRUNG TÂM ---
            doc.moveDown(1);
            if (batch.image_url) {
                const imgAbsPath = path.join(publicPath, batch.image_url);
                if (fs.existsSync(imgAbsPath)) {
                    doc.image(imgAbsPath, { fit: [220, 140], align: 'center' });
                    doc.moveDown(0.5);
                }
            }

            // --- 5. DÃY 3 MỘC NIỀM TIN (CÓ CHỮ KIỂM ĐỊNH TRÊN ĐẦU) ---
            const stampY = 660;
            const stampWidth = 85;
            const gap = 65;
            const stampsX = 60;

            const drawStampWithLabel = (x, file, label, date) => {
                const imgP = path.join(publicPath, `images/${file}`);
                if (fs.existsSync(imgP)) {
                    doc.fillColor('#ef4444').fontSize(8);
                    if (fs.existsSync(fontBoldPath)) doc.font(fontBoldPath);
                    doc.text('KIỂM ĐỊNH', x, stampY - 15, { width: stampWidth, align: 'center' });
                    doc.image(imgP, x, stampY, { width: stampWidth });
                    doc.fillColor('#475569').fontSize(7);
                    if (fs.existsSync(fontPath)) doc.font(fontPath);
                    doc.text(label, x, stampY + stampWidth - 10, { width: stampWidth, align: 'center' });
                    doc.text(date, x, stampY + stampWidth, { width: stampWidth, align: 'center' });
                }
            };

            // Vẽ 3 mộc
            drawStampWithLabel(stampsX, 'stamp.png', 'CỤC KIỂM ĐỊNH', new Date(batch.approved_at).toLocaleDateString('vi-VN'));
            drawStampWithLabel(stampsX + stampWidth + gap, 'processor_stamp.png', 'KCS NHÀ MÁY', new Date(batch.processed_at).toLocaleDateString('vi-VN'));
            
            let finalStamp = "store_stamp.png";
            if(destination === 'EXPORT') finalStamp = "export_stamp.png";
            if(destination === 'RETAILER') finalStamp = "retail_stamp.png";
            drawStampWithLabel(stampsX + (stampWidth + gap) * 2, finalStamp, `PHÂN PHỐI ${destination}`, new Date().toLocaleDateString('vi-VN'));

            // --- 6. MÃ BĂM BLOCKCHAIN (FOOTER) ---
            doc.fontSize(7).fillColor('#94a3b8').text(`Mã băm bảo mật (Blockchain Hash): ${hash}`, 45, 810);

            doc.end();
            stream.on('finish', () => resolve(pdfFileName));
        } catch (error) {
            reject(error);
        }
    });
};

exports.generateProcessorPDF = (batch, hash, fileName) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 40 });
            const publicPath = path.join(__dirname, '../../public');
            const pdfFileName = `/pdfs/${fileName}.pdf`;
            const fullPdfPath = path.join(publicPath, pdfFileName);
            const fontPath = path.join(__dirname, '../../fonts/ARIAL.TTF');

            if (fs.existsSync(fontPath)) doc.font(fontPath);
            const stream = fs.createWriteStream(fullPdfPath);
            doc.pipe(stream);

            // --- TIÊU ĐỀ ---
            doc.fillColor('#334155').fontSize(20).text('CHỨNG NHẬN CHẾ BIẾN & ĐÓNG GÓI', { align: 'center', bold: true });
            doc.moveDown();

            // --- THÔNG TIN LÔ HÀNG ---
            doc.fillColor('#000').fontSize(12);
            doc.text(`Sản phẩm: ${batch.product_name}`);
            doc.text(`Mã lô gốc: ${batch._id.toString().toUpperCase()}`);
            doc.fillColor('#0284c7').text(`TRỌNG LƯỢNG THÀNH PHẨM: ${batch.processor_weight} ${batch.unit}`, { bold: true });
            doc.fillColor('#000').text(`Giá niêm yết xuất xưởng: ${batch.processor_price?.toLocaleString()} VNĐ`);

            // --- HÌNH ẢNH CỦA NHÀ CHẾ BIẾN (Ảnh bao bì/thành phẩm) ---
            if (batch.processor_images && batch.processor_images.length > 0) {
                const imgPath = path.join(publicPath, batch.processor_images[0]); // Lấy ảnh đầu tiên nhà máy up
                if (fs.existsSync(imgPath)) {
                    doc.moveDown().text('Hình ảnh thành phẩm tại nhà máy:', { underlined: true });
                    doc.image(imgPath, { fit: [250, 150], align: 'center' });
                }
            }

            // --- DÃY MỘC XÁC THỰC (Side-by-side) ---
            const stampY = 650;
            // 1. Mộc Kiểm Định (từ chặng trước)
            const inspStamp = path.join(publicPath, 'images/stamp.png');
            if (fs.existsSync(inspStamp)) {
                doc.image(inspStamp, 300, stampY, { width: 90 });
                doc.fontSize(8).text('KIỂM ĐỊNH NIFC', 300, stampY - 10, { width: 90, align: 'center' });
            }

            // 2. Mộc Nhà Máy (Mộc mới của bạn)
            const procStamp = path.join(publicPath, 'images/processor_stamp.png');
            if (fs.existsSync(procStamp)) {
                doc.image(procStamp, 430, stampY, { width: 100 });
                doc.fontSize(8).text('XÁC NHẬN NHÀ MÁY', 430, stampY - 10, { width: 100, align: 'center' });
            }

            doc.fontSize(7).fillColor('#94a3b8').text(`Mã băm Blockchain: ${hash}`, 40, 800);
            doc.end();
            stream.on('finish', () => resolve(pdfFileName));
        } catch (error) { reject(error); }
    });
};
// HÀM 3: TẠO VĂN BẢN PHÂN PHỐI (CHẶNG CUỐI)
exports.generateDistributorPDF = (batch, hash, fileName, destination) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 40 });
            const publicPath = path.join(__dirname, '../../public');
            const pdfFileName = `/pdfs/${fileName}.pdf`;
            const fullPdfPath = path.join(publicPath, pdfFileName);
            const fontPath = path.join(__dirname, '../../fonts/ARIAL.TTF');

            // SỬA LỖI: Đảm bảo luồng stream được khởi tạo đúng
            const stream = fs.createWriteStream(fullPdfPath); 
            if (fs.existsSync(fontPath)) doc.font(fontPath);
            doc.pipe(stream);

            // --- TIÊU ĐỀ THEO THỊ TRƯỜNG ---
            let title = "GIẤY PHÉP LƯU HÀNH SIÊU THỊ";
            let stampFile = "store_stamp.png";
            if (destination === 'EXPORT') { title = "GIẤY PHÉP XUẤT KHẨU QUỐC TẾ"; stampFile = "export_stamp.png"; }
            if (destination === 'RETAILER') { title = "GIẤY PHÉP PHÂN PHỐI BÁN LẺ"; stampFile = "retail_stamp.png"; }

            doc.fillColor('#1e3a8a').fontSize(20).text(title, { align: 'center', bold: true });
            doc.moveDown();

            doc.fillColor('#000').fontSize(12);
            doc.text(`Sản phẩm: ${batch.product_name}`);
            doc.text(`Giá bán niêm yết (từ Nhà máy): ${batch.processor_price?.toLocaleString()} VNĐ`);
            doc.text(`Trọng lượng thành phẩm: ${batch.processor_weight} ${batch.unit}`);
            doc.text(`Thị trường chỉ định: ${destination}`);

            // --- VẼ DÃY 3 MỘC NIỀM TIN ---
            const sY = 650;
            // 1. Mộc Kiểm Định
            const img1 = path.join(publicPath, 'images/stamp.png');
            if (fs.existsSync(img1)) doc.image(img1, 100, sY, { width: 80 });
            
            // 2. Mộc Nhà Máy
            const img2 = path.join(publicPath, 'images/processor_stamp.png');
            if (fs.existsSync(img2)) doc.image(img2, 250, sY, { width: 90 });

            // 3. Mộc Thị Trường (Store/Export/Retail)
            const img3 = path.join(publicPath, `images/${stampFile}`);
            if (fs.existsSync(img3)) {
                doc.image(img3, 400, sY, { width: 100 });
                doc.fillColor('#ef4444').fontSize(8).text('CHỨNG THỰC PHÂN PHỐI', 400, sY - 10, { width: 100, align: 'center' });
            }

            doc.fontSize(7).fillColor('#94a3b8').text(`Mã băm chuỗi cung ứng cuối cùng: ${hash}`, 40, 800);
            doc.end();
            stream.on('finish', () => resolve(pdfFileName));
        } catch (error) { reject(error); }
    });
};