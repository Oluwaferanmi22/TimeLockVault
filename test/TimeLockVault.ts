import { expect } from "chai";
import { ethers } from "hardhat";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import { TimeLockVault } from "../typechain-types";

describe("TimeLockVault", function () {
  let timeLockVault: TimeLockVault;
  let owner: SignerWithAddress;
  let user1: SignerWithAddress;
  let user2: SignerWithAddress;
  const LOCK_DURATION = 60 * 60;

  beforeEach(async () => {
    [owner, user1, user2] = await ethers.getSigners();
    const TimeLockVault = await ethers.getContractFactory("TimeLockVault");
    timeLockVault = await TimeLockVault.deploy(LOCK_DURATION);
    await timeLockVault.waitForDeployment();
  });

  it("Should set the correct lock duration", async () => {
    expect(await timeLockVault.lockDuration()).to.equal(LOCK_DURATION);
  });

  it("Should accept deposits", async () => {
    const depositAmount = ethers.parseEther("1.0");
    await expect(
      timeLockVault.connect(user1).deposit({ value: depositAmount })
    ).to.emit(timeLockVault, "Deposited");
    
    const balance = await timeLockVault.balances(user1.address);
    expect(balance).to.equal(depositAmount);
  });

  it("Should not allow withdrawal before lock time", async () => {
    await timeLockVault.connect(user1).deposit({ value: ethers.parseEther("1.0") });
    await expect(
      timeLockVault.connect(user1).withdraw()
    ).to.be.revertedWith("Too early to withdraw");
  });

  it("Should allow withdrawal after lock time", async () => {
    const depositAmount = ethers.parseEther("1.0");
    await timeLockVault.connect(user1).deposit({ value: depositAmount });
    
    await ethers.provider.send("evm_increaseTime", [LOCK_DURATION + 1]);
    await ethers.provider.send("evm_mine", []);
    
    await expect(timeLockVault.connect(user1).withdraw())
      .to.emit(timeLockVault, "Withdrawn");
  });

  
  it("Should not allow multiple deposits", async () => {
    await timeLockVault.connect(user1).deposit({ value: ethers.parseEther("1.0") });
    await expect(
      timeLockVault.connect(user1).deposit({ value: ethers.parseEther("1.0") })
    ).to.be.revertedWith("Already deposited");
  });
});