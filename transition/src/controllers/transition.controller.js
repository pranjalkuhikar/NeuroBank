import Transition from "../models/transition.model.js";
import Account from "../models/account.model.js";
import Ledger from "../models/ledger.model.js";
import mongoose from "mongoose";
import { publishToQueue } from "../broker/rabbit.js";
import publishNotificationEvents from "../broker/consumer.js";
import { calculateLedgerBalance, parsePositiveAmount } from "../utils/transferRules.js";

export const createTransition = async (req, res) => {
  try {
    const { fromAccount, toAccount, idempotencyKey } = req.body;
    const amount = parsePositiveAmount(req.body.amount);
    if (!fromAccount || !toAccount || amount === null || !idempotencyKey) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (fromAccount === toAccount) {
      return res.status(400).json({
        message: "Source and destination accounts cannot be the same",
      });
    }

    const fromAccountObj = await Account.findById(fromAccount);
    if (!fromAccountObj) {
      return res.status(400).json({
        message: "Source account does not exist",
      });
    }

    let searchToId = toAccount;
    // If toAccount is not a valid ObjectId, try finding by accountNumber
    if (!mongoose.Types.ObjectId.isValid(toAccount)) {
      const account = await Account.findOne({
        accountNumber: String(toAccount),
      });
      if (!account) {
        return res.status(404).json({
          message:
            "Recipient account not found with the provided account number",
        });
      }
      searchToId = account._id;
    }

    const toAccountObj = await Account.findById(searchToId);
    if (!toAccountObj) {
      return res.status(400).json({
        message: "Invalid account ID. Recipient does not exist.",
      });
    }

    // Validation
    const isTransactionAlreadyExist = await Transition.findOne({
      idempotencyKey,
    });
    if (isTransactionAlreadyExist) {
      const statuses = ["completed", "pending", "failed"];
      if (statuses.includes(isTransactionAlreadyExist.status)) {
        return res.status(400).json({
          message: `Transition rejected: Already ${isTransactionAlreadyExist.status}`,
          transition: isTransactionAlreadyExist,
        });
      }
    }

    // Check Status
    if (
      fromAccountObj.status !== "active" ||
      toAccountObj.status !== "active"
    ) {
      return res.status(400).json({
        message: "Transition rejected: Account is not active",
      });
    }

    // Calculate sender balance from ledger (sum of credits - sum of debits)
    const ledgerEntries = await Ledger.find({ accountId: fromAccount });
    const balance = calculateLedgerBalance(ledgerEntries);

    if (balance < amount) {
      return res.status(400).json({
        message: "Insufficient amount. Please check your balance.",
        currentBalance: balance,
      });
    }

    // create Transition
    // First create transition
    const transition = await Transition.create({
      fromAccount,
      toAccount: searchToId,
      amount,
      idempotencyKey,
      status: "pending",
    });

    // Second create ledger entry for debit
    await Ledger.create({
      accountId: fromAccount,
      amount: amount,
      transitionId: transition._id,
      type: "debit",
    });

    // Simulate clearance
    await new Promise((resolve) => setTimeout(resolve, 15 * 1000));

    // Third create ledger entry for credit
    await Ledger.create({
      accountId: searchToId,
      amount: amount,
      transitionId: transition._id,
      type: "credit",
    });

    // Update status
    await Transition.findOneAndUpdate(
      { _id: transition._id },
      { status: "completed" },
    );

    await publishToQueue("transition.completed", {
      fromAccount: fromAccountObj._id,
      toAccount: toAccountObj._id,
      amount,
      transitionId: transition._id,
    });

    await publishNotificationEvents({
      transition,
      amount,
      fromAccountObj,
      toAccountObj,
      senderFallback: {
        email: req.user?.email,
        firstName: req.user?.fullName?.firstName,
        lastName: req.user?.fullName?.lastName,
      },
    });

    return res.status(201).json({
      message: "Transition created successfully",
      transition,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid account ID format. Recipient not found.",
      });
    }
    console.error("Transition Error:", error);
    return res.status(500).json({
      message: "Internal server error during transition",
    });
  }
};

export const getTransitions = async (req, res) => {
  try {
    const { accountId } = req.params;
    if (!accountId) {
      return res.status(400).json({
        message: "Account ID or Number is required",
      });
    }

    let searchId = accountId;
    // If accountId is not a valid ObjectId, try finding by accountNumber
    if (!mongoose.Types.ObjectId.isValid(accountId)) {
      const account = await Account.findOne({
        accountNumber: String(accountId),
      });
      if (!account) {
        return res.status(404).json({
          message: "Account not found with the provided account number",
        });
      }
      searchId = account._id;
    }

    const transitions = await Transition.find({
      $or: [{ fromAccount: searchId }, { toAccount: searchId }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("fromAccount toAccount", "accountNumber status");

    return res.status(200).json({
      transitions,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const generateInitialFunds = async (req, res) => {
  try {
    const { toAccount, idempotencyKey } = req.body;
    const amount = parsePositiveAmount(req.body.amount);
    if (!toAccount || amount === null || !idempotencyKey) {
      return res.status(400).json({
        message: "All fields are required (toAccount, amount, idempotencyKey)",
      });
    }

    let toUserAccount;
    // Check if toAccount is a valid ObjectId, otherwise treat it as an accountNumber
    if (mongoose.Types.ObjectId.isValid(toAccount)) {
      toUserAccount = await Account.findById(toAccount);
    }

    if (!toUserAccount) {
      toUserAccount = await Account.findOne({
        accountNumber: String(toAccount),
      });
    }

    if (!toUserAccount) {
      return res.status(400).json({
        message:
          "Target account does not exist. Please check the account ID or number.",
      });
    }

    const fromUserAccount = await Account.findOne({ owner: req.user.id });
    if (!fromUserAccount) {
      return res.status(400).json({
        message: "System account does not exist",
      });
    }

    const transition = await Transition.create({
      fromAccount: fromUserAccount._id,
      toAccount: toUserAccount._id,
      amount: amount,
      idempotencyKey: idempotencyKey,
      status: "pending",
    });

    await Ledger.create({
      accountId: fromUserAccount._id,
      amount: amount,
      transitionId: transition._id,
      type: "debit",
    });

    await Ledger.create({
      accountId: toUserAccount._id,
      amount: amount,
      transitionId: transition._id,
      type: "credit",
    });

    await Transition.findOneAndUpdate(
      { _id: transition._id },
      { status: "completed" },
    );

    await publishToQueue("transition.completed", {
      fromAccount: fromUserAccount._id,
      toAccount: toUserAccount._id,
      amount,
      transitionId: transition._id,
    });

    await publishNotificationEvents({
      transition,
      amount,
      fromAccountObj: fromUserAccount,
      toAccountObj: toUserAccount,
      senderFallback: {
        email: req.user?.email,
        firstName: req.user?.fullName?.firstName,
        lastName: req.user?.fullName?.lastName,
      },
    });

    return res.status(201).json({
      message: "Initial funds generated successfully",
      transition,
    });
  } catch (error) {
    console.error("Fund Generation Error:", error);
    return res.status(500).json({
      message: "Internal server error during fund generation",
    });
  }
};
