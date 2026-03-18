// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Traceability {
    struct Step {
        string action;
        string dataHash;
        uint256 time;
        address performer;
    }

    // Lưu trữ lịch sử theo ID lô hàng
    mapping(string => Step[]) public history;

    // Hàm thêm một chặng mới vào chuỗi cung ứng
    function addStep(string memory _batchId, string memory _action, string memory _dataHash) public {
        history[_batchId].push(Step(_action, _dataHash, block.timestamp, msg.sender));
    }

    // Hàm lấy số lượng chặng đã đi của 1 lô hàng
    function getStepCount(string memory _batchId) public view returns (uint256) {
        return history[_batchId].length;
    }
}