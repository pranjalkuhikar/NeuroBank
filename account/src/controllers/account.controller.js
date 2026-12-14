import Account from "../models/account.model.js";
import { publishToQueue } from "../broker/rabbit.js";
import generateAccountNumber from "../utils/generateNumber.js";

export const createAccount = async (req, res) => {
  try {
    const accountType = req.body.accountType || "saving";
    if (!["saving", "current"].includes(accountType)) {
      return res.status(400).json({ message: "Account type must be saving or current" });
    }
    const accountExists = await Account.findOne({
      owner: req.user.id,
      accountType,
    });
    if (accountExists) {
      return res.status(409).json({
        message: `A ${accountType} account already exists`,
        account: accountExists,
      });
    }
    const account = await Account.create({
      owner: req.user.id,
      ownerName: req.user.fullName,
      accountNumber: generateAccountNumber(),
      accountType,
      balance: 0,
      currency: "INR",
      status: "active",
    });
    await publishToQueue("account.created", {
      ...account.toObject(),
      ownerEmail: req.user.email,
      ownerName: req.user.fullName,
    });
    await publishToQueue("notification.account_created", {
      email: req.user.email,
      ownerName: req.user.fullName,
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      balance: account.balance,
      currency: account.currency,
      status: account.status,
    });
    return res.status(201).json({ message: "Account Created", account });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "An account of this type already exists" });
    }
    return res.status(500).json({ message: error.message });
  }
};

export const getAccounts = async (req, res) => {
  try {
    const accounts = await Account.find({ owner: req.user.id }).sort({ createdAt: 1 });
    return res.status(200).json({ message: "Accounts Retrieved", accounts });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAccount = async (req, res) => {
  try {
    const account = await Account.findOne({
      owner: req.user.id,
    });
    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }
    return res.status(200).json({ message: "Balance Retrieved", account });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const user = async (req, res) => {
  try {
    const owner = req.user;
    if (!owner) {
      return res.status(404).json({
        message: "User not found",
      });
    }
    return res.status(200).json({ message: "User Retrieved", owner });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};
