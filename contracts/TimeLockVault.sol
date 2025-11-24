// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TimeLockVault {
    mapping(address => uint256) public balances;
    mapping(address => uint256) public unlockTimes;
    uint256 public lockDuration;

    event Deposited(address user, uint256 amount, uint256 unlockTime);
    event Withdrawn(address user, uint256 amount);

    constructor(uint256 _lockDuration) {
        lockDuration = _lockDuration;
    }

    function deposit() public payable {
        require(msg.value > 0, "Need to send some ETH");
        require(balances[msg.sender] == 0, "Already deposited");
        
        uint256 unlockTime = block.timestamp + lockDuration;
        balances[msg.sender] = msg.value;
        unlockTimes[msg.sender] = unlockTime;
        
        emit Deposited(msg.sender, msg.value, unlockTime);
    }

    
    function withdraw() public {
        require(balances[msg.sender] > 0, "No deposit found");
        require(block.timestamp >= unlockTimes[msg.sender], "Too early to withdraw");
        
        uint256 amount = balances[msg.sender];
        balances[msg.sender] = 0;
        
        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        require(sent, "Failed to send ETH");
        
        emit Withdrawn(msg.sender, amount);
    }
}