const { Web3 } = require('web3');
const web3 = new Web3("HTTP://127.0.0.1:7545"); 

// --- ABI: Giữ nguyên từ Remix, chỉ cần 1 cặp ngoặc vuông [ ] ---
const contractABI = [{"inputs":[{"internalType":"string","name":"_batchId","type":"string"},{"internalType":"string","name":"_action","type":"string"},{"internalType":"string","name":"_dataHash","type":"string"}],"name":"addStep","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"string","name":"_batchId","type":"string"}],"name":"getStepCount","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"string","name":"","type":"string"},{"internalType":"uint256","name":"","type":"uint256"}],"name":"history","outputs":[{"internalType":"string","name":"action","type":"string"},{"internalType":"string","name":"dataHash","type":"string"},{"internalType":"uint256","name":"time","type":"uint256"},{"internalType":"address","name":"performer","type":"address"}],"stateMutability":"view","type":"function"}];
// --- ĐỊA CHỈ: Phải thay đổi mỗi khi bạn Deploy lại hợp đồng ---
const contractAddress = "0xB9EDA6177F320af2645A8419f3c7bD5ada0e0a54"; 

const contract = new web3.eth.Contract(contractABI, contractAddress);
exports.recordStep = async (batchId, action, dataHash) => {
    try {
        const accounts = await web3.eth.getAccounts();
        const receipt = await contract.methods.addStep(batchId.toString(), action, dataHash).send({
            from: accounts[0],
            gas: 3000000
        });
        console.log(`🔗 Blockchain: Đã ghi chặng [${action}] cho lô [${batchId}]`);
        return receipt.transactionHash;
    } catch (error) {
        console.error(`❌ Lỗi Blockchain tại chặng ${action}:`, error.message);
        return null;
    }
};
exports.recordOnBlockchain = async (batchId, dataHash) => {
    try {
        const accounts = await web3.eth.getAccounts();
        
        // Thực hiện ghi dữ liệu lên Ganache
        const receipt = await contract.methods.recordBatch(batchId, dataHash).send({
            from: accounts[0], // Ví số 0 trong Ganache (ví giàu nhất)
            gas: 3000000
        });

        console.log("🔗 Đã ghi vào Block số:", receipt.blockNumber);
        console.log("🚀 Transaction Hash:", receipt.transactionHash);
        
        return receipt.transactionHash; // Trả về TX Hash để lưu vào MongoDB
    } catch (error) {
        console.error("❌ Lỗi kết nối Ganache:", error.message);
        return null;
    }
};

exports.recordOnBlockchain = async (batchId, dataHash) => {
    try {
        console.log("🚀 Đang chuẩn bị ghi vào Blockchain..."); // Dòng kiểm tra 1
        const accounts = await web3.eth.getAccounts();
        console.log("💳 Đang dùng ví:", accounts[0]); // Dòng kiểm tra 2

        const receipt = await contract.methods.recordBatch(batchId, dataHash).send({
            from: accounts[0],
            gas: 3000000
        });

        console.log("🔗 Ghi thành công vào Block:", receipt.blockNumber);
        return receipt.transactionHash;
    } catch (error) {
        // Dòng này cực kỳ quan trọng để bắt bệnh
        console.log("❌ LỖI BLOCKCHAIN THẬT SỰ:", error); 
        return null;
    }
};