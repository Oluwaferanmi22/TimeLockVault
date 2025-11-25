import { expect } from "chai";
import { ethers } from "hardhat";

describe("ERC20 Token", function () {
  let Token, token: any, owner: any, addr1: any, addr2: any;
  const initialSupply = ethers.utils.parseEther("1000000");
  const tokenName = "TestToken";
  const tokenSymbol = "TT";

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    Token = await ethers.getContractFactory("ERC20");
    token = await Token.deploy(tokenName, tokenSymbol, 18, initialSupply);
    await token.deployed();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await token.balanceOf(owner.address)).to.equal(initialSupply);
    });

    it("Should assign the total supply of tokens to the owner", async function () {
      const ownerBalance = await token.balanceOf(owner.address);
      expect(await token.totalSupply()).to.equal(ownerBalance);
    });
  });

  describe("Transactions", function () {
    it("Should transfer tokens between accounts", async function () {
      const transferAmount = ethers.utils.parseEther("100");
      
      // Transfer tokens from owner to addr1
      await token.transfer(addr1.address, transferAmount);
      expect(await token.balanceOf(addr1.address)).to.equal(transferAmount);

      // Transfer tokens from addr1 to addr2
      await token.connect(addr1).transfer(addr2.address, transferAmount);
      expect(await token.balanceOf(addr1.address)).to.equal(0);
      expect(await token.balanceOf(addr2.address)).to.equal(transferAmount);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const initialOwnerBalance = await token.balanceOf(owner.address);

      // Try to send more than the owner has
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