import mongoose from "mongoose";
import Transition from "../models/transition.model.js";
import Account from "../models/account.model.js";
import Ledger from "../models/ledger.model.js";
import config from "../configs/config.js";
import { publishToQueue } from "../broker/rabbit.js";
import publishNotificationEvents from "../broker/consumer.js";
import {
  isValidPinFormat,
  parsePositiveAmount,
  roundCurrency,
  verifyUserTransactionPin,
} from "../utils/transferRules.js";

const getAccountByReference = async (reference, session) => {
  if (mongoose.Types.ObjectId.isValid(reference)) {
    const byId = await Account.findById(reference).session(session);
    if (byId) return byId;
  }
  return Account.findOne({ accountNumber: String(reference) }).session(session);
};

const getLedgerBalance = async (accountId, session) => {
  const totals = await Ledger.aggregate([
    { $match: { accountId: String(accountId) } },
    { $group: { _id: "$type", total: { $sum: "$amount" } } },
  ]).session(session);

  let credits = 0;
  let debits = 0;
  for (const row of totals) {
    if (row._id === "credit") credits = Number(row.total || 0);
    if (row._id === "debit") debits = Number(row.total || 0);
  }
  return roundCurrency(credits - debits);
};

const replayIdempotentRequest = async (idempotencyKey, fromAccount, toAccount, amount, res) => {
  const existing = await Transition.findOne({ idempotencyKey });
  if (!existing) return false;

  const sameRequest =
    String(existing.fromAccount) === String(fromAccount) &&
    String(existing.toAccount) === String(toAccount) &&
    Number(existing.amount) === Number(amount);

  if (!sameRequest) {
    res.status(409).json({ message: "Idempotency key was already used for a different request" });
    return true;
  }

  if (existing.status === "completed") {
    res.status(200).json({ message: "Transition already completed", transition: existing, replayed: true });
    return true;
  }

  res.status(409).json({
    message: "A request with this idempotency key already exists",
    transition: existing,
  });
  return true;
};

const publishTransitionEvents = async ({
  transition,
  amount,
  fromAccountObj,
  toAccountObj,
  senderFallback,
}) => {
  // The database transaction is already committed. Messaging failures must not
  // turn a successful transfer into an apparent failure that clients may retry.
  try {
    await publishToQueue("transition.completed", {
      fromAccount: fromAccountObj._id,
      toAccount: toAccountObj._id,
      amount,
      transitionId: transition._id,
    });
  } catch (error) {
    console.error("Unable to publish transition.completed:", error);
  }

  try {
    await publishNotificationEvents({
      transition,
      amount,
      fromAccountObj,
      toAccountObj,
      senderFallback,
    });
  } catch (error) {
    console.error("Unable to publish transition notification:", error);
  }
};

export const createTransition = async (req, res) => {
  const { fromAccount, toAccount, idempotencyKey, pin, note } = req.body;
  const amount = parsePositiveAmount(req.body.amount);

  if (!fromAccount || !toAccount || !idempotencyKey || amount === null) {
    return res.status(400).json({
      message: "Valid source, destination, positive amount (up to 2 decimals), and idempotency key are required",
    });
  }
  if (String(fromAccount).trim() === String(toAccount).trim()) {
    return res.status(400).json({ message: "Source and destination accounts cannot be the same" });
  }
  if (typeof idempotencyKey !== "string" || idempotencyKey.trim().length < 8 || idempotencyKey.length > 128) {
    return res.status(400).json({ message: "Idempotency key must be between 8 and 128 characters" });
  }

  const cleanNote = typeof note === "string" ? note.trim().slice(0, 200) : "";

  if (!isValidPinFormat(pin)) {
    return res.status(400).json({
      code: "PIN_REQUIRED",
      message: "Valid 4-digit transaction PIN is required",
    });
  }

  const pinVerification = await verifyUserTransactionPin({
    pin,
    token: req.authToken,
    authServiceUrl: config.AUTH_SERVICE_URL,
  });
  if (!pinVerification.ok) {
    return res.status(pinVerification.status).json({
      code: pinVerification.code,
      message: pinVerification.message,
    });
  }

  const sourceForReplay = await getAccountByReference(fromAccount);
  const recipientForReplay = await getAccountByReference(toAccount);
  const existing = await replayIdempotentRequest(
    idempotencyKey.trim(),
    sourceForReplay?._id ?? fromAccount,
    recipientForReplay?._id ?? toAccount,
    amount,
    res,
  );
  if (existing) return;

  const session = await mongoose.startSession();
  let completedTransition;
  let fromAccountObj;
  let toAccountObj;

  try {
    await session.withTransaction(async () => {
      fromAccountObj = await getAccountByReference(fromAccount, session);
      toAccountObj = await getAccountByReference(toAccount, session);

      if (!fromAccountObj) {
        const error = new Error("Source account not found");
        error.statusCode = 404;
        throw error;
      }
      if (!toAccountObj) {
        const error = new Error("Recipient account not found");
        error.statusCode = 404;
        throw error;
      }
      if (String(fromAccountObj._id) === String(toAccountObj._id)) {
        const error = new Error("Source and destination accounts cannot be the same");
        error.statusCode = 400;
        throw error;
      }
      if (String(fromAccountObj.owner) !== String(req.user?.id)) {
        const error = new Error("You are not allowed to transfer from this account");
        error.statusCode = 403;
        throw error;
      }
      if (fromAccountObj.status !== "active" || toAccountObj.status !== "active") {
        const error = new Error("Both accounts must be active");
        error.statusCode = 400;
        throw error;
      }

      // Touch the source account inside the transaction. This creates a write
      // conflict for concurrent transfers from the same account, so two requests
      // cannot both validate against the same ledger snapshot.
      await Account.updateOne(
        { _id: fromAccountObj._id },
        { $inc: { __v: 1 } },
        { session },
      );

      const balance = await getLedgerBalance(fromAccountObj._id, session);
      if (balance < amount) {
        const error = new Error("Insufficient funds");
        error.statusCode = 400;
        error.currentBalance = balance;
        throw error;
      }

      const transition = new Transition({
        fromAccount: fromAccountObj._id,
        toAccount: toAccountObj._id,
        amount,
        note: cleanNote,
        idempotencyKey: idempotencyKey.trim(),
        status: "pending",
      });
      await transition.save({ session });

      await Ledger.create(
        [
          { accountId: String(fromAccountObj._id), amount, transitionId: transition._id, type: "debit" },
          { accountId: String(toAccountObj._id), amount, transitionId: transition._id, type: "credit" },
        ],
        { session, ordered: true },
      );

      transition.status = "completed";
      await transition.save({ session });
      completedTransition = transition;
    });

    await publishTransitionEvents({
      transition: completedTransition,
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
      transition: completedTransition,
    });
  } catch (error) {
    if (error?.code === 11000) {
      const existingTransition = await Transition.findOne({ idempotencyKey: idempotencyKey.trim() });
      if (
        existingTransition &&
        String(existingTransition.fromAccount) === String(fromAccountObj?._id ?? fromAccount) &&
        String(existingTransition.toAccount) === String(toAccountObj?._id ?? toAccount) &&
        Number(existingTransition.amount) === amount &&
        existingTransition.status === "completed"
      ) {
        return res.status(200).json({
          message: "Transition already completed",
          transition: existingTransition,
          replayed: true,
        });
      }
      return res.status(409).json({ message: "Idempotency key conflict" });
    }
    console.error("Transition Error:", error);
    return res.status(error.statusCode || 500).json({
      message: error.message || "Internal server error during transition",
      ...(error.currentBalance !== undefined ? { currentBalance: error.currentBalance } : {}),
    });
  } finally {
    await session.endSession();
  }
};

export const getTransitions = async (req, res) => {
  try {
    const { accountId } = req.params;
    if (!accountId) {
      return res.status(400).json({ message: "Account ID or Number is required" });
    }

    const account = await getAccountByReference(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    if (String(account.owner) !== String(req.user?.id)) {
      return res.status(403).json({
        message: "You are not allowed to view transactions for this account",
      });
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;
    const filter = {
      $or: [{ fromAccount: account._id }, { toAccount: account._id }],
    };

    const [transitions, total] = await Promise.all([
      Transition.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("fromAccount toAccount", "accountNumber status"),
      Transition.countDocuments(filter),
    ]);

    return res.status(200).json({
      transitions,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + transitions.length < total,
      },
    });
  } catch (error) {
    console.error("Get transitions error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const generateInitialFunds = async (req, res) => {
  const { toAccount, idempotencyKey } = req.body;
  const amount = parsePositiveAmount(req.body.amount);

  if (!toAccount || !idempotencyKey || amount === null) {
    return res.status(400).json({
      message: "Valid target account, positive amount (up to 2 decimals), and idempotency key are required",
    });
  }
  if (typeof idempotencyKey !== "string" || idempotencyKey.trim().length < 8 || idempotencyKey.length > 128) {
    return res.status(400).json({ message: "Idempotency key must be between 8 and 128 characters" });
  }

  const key = idempotencyKey.trim();
  const targetForReplay = await getAccountByReference(toAccount);
  const existing = await Transition.findOne({ idempotencyKey: key });
  if (existing) {
    const sameFundingRequest =
      existing.type === "funding" &&
      !existing.fromAccount &&
      String(existing.toAccount) === String(targetForReplay?._id ?? toAccount) &&
      Number(existing.amount) === amount;

    if (sameFundingRequest && existing.status === "completed") {
      return res.status(200).json({
        message: "Initial funding already completed",
        transition: existing,
        replayed: true,
      });
    }
    return res.status(409).json({
      message: "Idempotency key was already used for a different request",
      transition: existing,
    });
  }

  const session = await mongoose.startSession();
  let completedTransition;
  let toUserAccount;

  try {
    await session.withTransaction(async () => {
      toUserAccount = await getAccountByReference(toAccount, session);

      if (!toUserAccount) {
        const error = new Error("Target account does not exist");
        error.statusCode = 404;
        throw error;
      }
      if (toUserAccount.status !== "active") {
        const error = new Error("Target account must be active");
        error.statusCode = 400;
        throw error;
      }

      const transition = new Transition({
        type: "funding",
        toAccount: toUserAccount._id,
        amount,
        idempotencyKey: key,
        status: "pending",
      });
      await transition.save({ session });

      // Funding is a system-authorized credit. It must not debit a customer's
      // account or require a negative-balance system account as its source.
      await Ledger.create(
        [{
          accountId: String(toUserAccount._id),
          amount,
          transitionId: transition._id,
          type: "credit",
        }],
        { session },
      );

      transition.status = "completed";
      await transition.save({ session });
      completedTransition = transition;
    });

    // The account service consumer accepts a missing fromAccount and applies
    // only the recipient credit. The event is published after the DB commit.
    try {
      await publishToQueue("transition.completed", {
        toAccount: toUserAccount._id,
        amount,
        transitionId: completedTransition._id,
      });
    } catch (error) {
      console.error("Unable to publish initial funding event:", error);
    }

    return res.status(201).json({
      message: "Initial funds generated successfully",
      transition: completedTransition,
    });
  } catch (error) {
    if (error?.code === 11000) {
      const existingTransition = await Transition.findOne({ idempotencyKey: key });
      if (
        existingTransition &&
        existingTransition.type === "funding" &&
        !existingTransition.fromAccount &&
        String(existingTransition.toAccount) === String(toUserAccount?._id ?? targetForReplay?._id) &&
        Number(existingTransition.amount) === amount &&
        existingTransition.status === "completed"
      ) {
        return res.status(200).json({
          message: "Initial funding already completed",
          transition: existingTransition,
          replayed: true,
        });
      }
      return res.status(409).json({ message: "Idempotency key conflict" });
    }
    console.error("Fund Generation Error:", error);
    return res.status(error.statusCode || 500).json({
      message: error.message || "Internal server error during fund generation",
    });
  } finally {
    await session.endSession();
  }
};
