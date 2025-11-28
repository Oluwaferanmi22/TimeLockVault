// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { expect } from "chai";
import hre from "hardhat";

describe("ERC20Token", function () {
  // Setup fixture function
  async function deployERC20TokenFixture() {
    const tokenName = "DLTAfrica Token";
    const tokenSymbol = "DLT";

    // get accounts from ethers
    const [owner, account1, account2, account3] = await hre.ethers.getSigners();

    const ERC20Token = await hre.ethers.getContractFactory("ERC20Token");
    const erc20token = await ERC20Token.deploy(tokenName, tokenSymbol);
    await erc20token.deployed();

    const initialSupply = 1_000_000 * (10 ** 18); // As defined in the constructor

    return {
      tokenName,
      tokenSymbol,
      initialSupply,
      erc20token,
      owner,
      account1,
      account2,
      account3,
    };
  }

  describe("Deployment", function () {
    it("Should set the right token name and symbol", async function () {
      const { erc20token, tokenName, tokenSymbol } = await loadFixture(
        deployERC20TokenFixture
      );

      expect(await erc20token.name()).to.equal(tokenName);
      expect(await erc20token.symbol()).to.equal(tokenSymbol);
      expect(await erc20token.decimals()).to.equal(18);
    });

    it("Should mint initial supply to the owner", async function () {
      const { erc20token, owner, initialSupply } = await loadFixture(deployERC20TokenFixture);
      expect(await erc20token.balanceOf(owner.address)).to.equal(initialSupply);
      expect(await erc20token.totalSupply()).to.equal(initialSupply);
    });
  });

  describe("Transfer Tests", function () {
    it("Should transfer tokens between accounts", async function () {
      const { erc20token, owner, account1, account2 } = await loadFixture(deployERC20TokenFixture);
      const transferAmount = 1000 * 10 ** 18;
      
      // Transfer from owner to account1
      await expect(erc20token.transfer(account1.address, transferAmount))
        .to.emit(erc20token, 'Transfer')
        .withArgs(owner.address, account1.address, transferAmount);
      
      expect(await erc20token.balanceOf(account1.address)).to.equal(transferAmount);
      
      // Transfer from account1 to account2
      await expect(erc20token.connect(account1).transfer(account2.address, transferAmount))
        .to.emit(erc20token, 'Transfer')
        .withArgs(account1.address, account2.address, transferAmount);
      
      expect(await erc20token.balanceOf(account1.address)).to.equal(0);
      expect(await erc20token.balanceOf(account2.address)).to.equal(transferAmount);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const { erc20token, account1, account2 } = await loadFixture(deployERC20TokenFixture);
      const initialBalance = await erc20token.balanceOf(account1.address);
      
      // Try to transfer more than balance
      await expect(
        erc20token.connect(account1).transfer(account2.address, initialBalance.add(1))
      ).to.be.revertedWith("ERC20: transfer amount exceeds balance");
      
      // Balance should remain unchanged
      expect(await erc20token.balanceOf(account1.address)).to.equal(initialBalance);
    });
    
    it("Should revert if sender is address zero", async function () {
      const { erc20token, owner, account1 } = await loadFixture(
        deployERC20TokenFixture
      );

      const zeroAddress = "0x0000000000000000000000000000000000000000";
      await expect(
        erc20token.transferFrom(
          zeroAddress,
          account1.address,
          1000 * 10 ** 18
        )
      ).to.be.revertedWith("ERC20: transfer from the zero address");
    });

    it("Should revert if recipient is address zero", async function () {
      const { erc20token, owner } = await loadFixture(deployERC20TokenFixture);
      const zeroAddress = "0x0000000000000000000000000000000000000000";
      await expect(
        erc20token.transfer(zeroAddress, 1000 * 10 ** 18)
      ).to.be.revertedWith("ERC20: transfer to the zero address");
    });
    
    it("Should handle zero amount transfers", async function () {
      const { erc20token, owner, account1 } = await loadFixture(deployERC20TokenFixture);
      const initialBalance = await erc20token.balanceOf(owner.address);
      
      // Transfer 0 tokens
      await expect(erc20token.transfer(account1.address, 0))
        .to.emit(erc20token, 'Transfer')
        .withArgs(owner.address, account1.address, 0);
      
      // Balances should remain the same
      expect(await erc20token.balanceOf(owner.address)).to.equal(initialBalance);
      expect(await erc20token.balanceOf(account1.address)).to.equal(0);
        erc20token.connect(owner).transfer(account1.address, 0)
      ).to.be.revertedWith("Amount must be greater than zero");
    });

    it("Should revert if sender has insufficient balance", async function () {
      const { erc20token, owner, account1 } = await loadFixture(
        deployERC20TokenFixture
      );
      const amount = hre.ethers.parseUnits("10000000", 18); // 10 million

      await expect(
        erc20token.connect(owner).transfer(account1.address, amount)
      ).to.be.revertedWith("Insufficient balance");
    });

    it("Should transfer tokens successfully", async function () {
      const { erc20token, owner, account1 } = await loadFixture(
        deployERC20TokenFixture
      );

      const initialBalancOfAccount1 = await erc20token.balanceOf(
        account1.address
      );
      const initialbalanceOfOwner = await erc20token.balanceOf(owner.address);
      const amountToTransfer = hre.ethers.parseUnits("100", 18); //100 tokens

      const tx = await erc20token
        .connect(owner)
        .transfer(account1.address, amountToTransfer);

      const account1BalanceAfterTransfer = await erc20token.balanceOf(
        account1.address
      );
      const ownerBalanceAfterTransfer = await erc20token.balanceOf(
        owner.address
      );

      expect(account1BalanceAfterTransfer).to.be.greaterThan(
        initialBalancOfAccount1
      );
      expect(ownerBalanceAfterTransfer).to.be.lessThan(initialbalanceOfOwner);
      expect(account1BalanceAfterTransfer).to.equal(
        initialBalancOfAccount1 + amountToTransfer
      );
    });

    it("Should emit Transfer event on successful transfer", async function () {
      const { erc20token, owner, account1 } = await loadFixture(
        deployERC20TokenFixture
      );
      const amountToTransfer = hre.ethers.parseUnits("100", 18);

      await expect(
        erc20token.connect(owner).transfer(account1.address, amountToTransfer)
      )
        .to.emit(erc20token, "Transfer")
        .withArgs(owner.address, account1.address, amountToTransfer);
    });
  });
});