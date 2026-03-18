const path = require('path');
const fs = require('fs');
const solc = require('solc');
const { Web3 } = require('web3');

const web3 = new Web3("HTTP://127.0.0.1:7545"); 

async function deploy() {
    try {
        const accounts = await web3.eth.getAccounts();
        console.log('🚀 Đang chuẩn bị Deploy bằng ví:', accounts[0]);

        // 1. Đọc file Solidity
        const contractPath = path.resolve(__dirname, '../contracts', 'Traceability.sol');
        if (!fs.existsSync(contractPath)) {
            throw new Error("Không tìm thấy file Traceability.sol trong thư mục contracts!");
        }
        const source = fs.readFileSync(contractPath, 'utf8');

        // 2. Cấu hình biên dịch chuẩn xác
        const input = {
            language: 'Solidity',
            sources: { 'Traceability.sol': { content: source } },
            settings: { 
                optimizer: { enabled: true, runs: 200 },
                evmVersion: 'london', // Chặn lỗi invalid opcode trên Ganache
                outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } } 
            }
        };

        // 3. Biên dịch và kiểm tra lỗi cú pháp
        console.log('📦 Đang biên dịch hợp đồng...');
        const output = JSON.parse(solc.compile(JSON.stringify(input)));
        
        if (output.errors) {
            output.errors.forEach(err => {
                console.error(`❌ Lỗi biên dịch: ${err.formattedMessage}`);
            });
            if (output.errors.some(err => err.severity === 'error')) {
                throw new Error("Biên dịch thất bại. Vui lòng sửa lỗi Solidity!");
            }
        }

        const contractData = output.contracts['Traceability.sol']['Traceability'];
        const abi = contractData.abi;
        const bytecode = contractData.evm.bytecode.object;

        // 4. Triển khai lên mạng Ganache
        const contract = new web3.eth.Contract(abi);
        const deployTx = contract.deploy({ data: '0x' + bytecode });
        
        console.log('⏳ Đang gửi giao dịch lên Ganache...');
        const deployedContract = await deployTx.send({
            from: accounts[0],
            gas: 3000000
        });

        console.log('\n--------------------------------------------');
        console.log('✅ DEPLOY THÀNH CÔNG RỰC RỠ!');
        console.log('📍 ĐỊA CHỈ (CONTRACT ADDRESS):');
        console.log(deployedContract.options.address);
        console.log('\n📜 MÃ ABI (Copy toàn bộ dòng dưới dán vào blockchainService.js):');
        console.log(JSON.stringify(abi));
        console.log('--------------------------------------------\n');

    } catch (error) {
        console.error('❌ LỖI HỆ THỐNG:', error.message);
    }
}

deploy();