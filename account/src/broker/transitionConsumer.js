import mongoose from "mongoose";
import { subscribeToQueue } from "./rabbit.js";
import Account from "../models/account.model.js";
import ProcessedTransition from "../models/processedTransition.model.js";

export const startTransitionConsumer = async () => {
  try {
    await subscribeToQueue("transition.completed", async (data) => {
      const { fromAccount, toAccount, amount, transitionId } = data;

      if (!transitionId || !toAccount || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
        throw new Error("Invalid transition.completed event payload");
      }

      const alreadyProcessed = await ProcessedTransition.exists({ transitionId });
      if (alreadyProcessed) {
        console.info(`Transition ${transitionId} was already applied; skipping duplicate event.`);
        return;
      }

      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const duplicate = await ProcessedTransition.findOne({ transitionId }).session(session);
          if (duplicate) return;

          if (fromAccount) {
            const sender = await Account.findById(fromAccount).session(session);
            if (!sender) throw new Error(`Sender account ${fromAccount} was not found`);
            const debit = await Account.updateOne(
              { _id: fromAccount, balance: { $gte: Number(amount) } },
              { $inc: { balance: -Number(amount) } },
              { session, runValidators: true },
            );
            if (debit.modifiedCount !== 1) {
              throw new Error("Insufficient funds: account balance cannot become negative");
            }
          }

          const receiver = await Account.findById(toAccount).session(session);
          if (!receiver) throw new Error(`Recipient account ${toAccount} was not found`);
          await Account.updateOne(
            { _id: toAccount },
            { $inc: { balance: Number(amount) } },
            { session },
          );

          await ProcessedTransition.create([{ transitionId }], { session });
        });
      } catch (error) {
        // A competing consumer may win the unique transitionId insert. Treat
        // that duplicate as successfully handled so RabbitMQ does not requeue it.
        if (error?.code === 11000) {
          console.info(`Transition ${transitionId} was concurrently processed; skipping duplicate event.`);
          return;
        }
        throw error;
      } finally {
        await session.endSession();
      }
    });
    console.log("Transition consumer started");
  } catch (error) {
    console.error("Failed to start transition consumer:", error);
  }
};
