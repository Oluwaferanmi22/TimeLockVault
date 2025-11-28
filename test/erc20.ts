import { expect } from "chai";
import { ethers } from "hardhat";

describe("ERC20 Token", function () {
  let Token, token: any, owner: any, addr1: any, addr2: any;
  const initialSupply = ethers.utils.parseEther("1000000");
  const tokenName = "TestToken";
  const tokenSymbol = "TT";
  const decimals = 18;
  const zeroAddress = "0x0000000000000000000000000000000000000000";

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    Token = await ethers.getContractFactory("ERC20");
    token = await Token.deploy(tokenName, tokenSymbol, decimals, initialSupply);
    await token.deployed();
  });

  describe("Deployment", function () {
    it("Should set the right owner balance", async function () {
      expect(await token.balanceOf(owner.address)).to.equal(initialSupply);
    });

    it("Should assign the total supply of tokens to the owner", async function () {
      const ownerBalance = await token.balanceOf(owner.address);
      expect(await token.totalSupply()).to.equal(ownerBalance);
    });

    it("Should set the correct token name and symbol", async function () {
      expect(await token.name()).to.equal(tokenName);
      expect(await token.symbol()).to.equal(tokenSymbol);
      expect(await token.decimals()).to.equal(decimals);
    });
  });

  describe("Transactions", function () {
    const transferAmount = ethers.utils.parseEther("100");
    
    it("Should transfer tokens between accounts", async function () {
      // Transfer tokens from owner to addr1
      await expect(token.transfer(addr1.address, transferAmount))
        .to.emit(token, 'Transfer')
        .withArgs(owner.address, addr1.address, transferAmount);
      
      expect(await token.balanceOf(addr1.address)).to.equal(transferAmount);
      expect(await token.balanceOf(owner.address)).to.equal(initialSupply.sub(transferAmount));

      // Transfer tokens from addr1 to addr2
      await expect(token.connect(addr1).transfer(addr2.address, transferAmount))
        .to.emit(token, 'Transfer')
        .withArgs(addr1.address, addr2.address, transferAmount);
      
      expect(await token.balanceOf(addr1.address)).to.equal(0);
      expect(await token.balanceOf(addr2.address)).to.equal(transferAmount);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const initialOwnerBalance = await token.balanceOf(owner.address);

      // Try to send from zero address (should fail)
      await expect(
        token.transfer(zeroAddress, 1)
      ).to.be.revertedWith("ERC20: transfer to the zero address");

      // Try to send more than the owner has (from addr1 which has 0 balance)
      await expect(
        token.connect(addr1).transfer(owner.address, 1)
      ).to.be.revertedWith("ERC20: transfer amount exceeds balance");

      // Owner balance shouldn't have changed
      expect(await token.balanceOf(owner.address)).to.equal(initialOwnerBalance);
    });
  });

  describe("Approval and Allowance", function () {
    it("Should approve tokens for delegated transfer", async function () {
      const amount = ethers.utils.parseEther("100");
      
      // Approve addr1 to spend tokens on behalf of owner
      await token.approve(addr1.address, amount);
      expect(await token.allowance(owner.address, addr1.address)).to.equal(amount);
      
      // Transfer tokens from owner to addr2 using transferFrom
      await token.connect(addr1).transferFrom(owner.address, addr2.address, amount);
      
      // Check balances
      expect(await token.balanceOf(owner.address)).to.equal(initialSupply.sub(amount));
      expect(await token.balanceOf(addr2.address)).to.equal(amount);
    });
  });
});