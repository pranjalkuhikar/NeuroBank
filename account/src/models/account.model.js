import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    ownerName: {
      firstName: {
        type: String,
        required: true,
        trim: true,
      },
      lastName: {
        type: String,
        required: true,
        trim: true,
      },
    },

    accountNumber: {
      type: String,
      required: true,
      unique: true,
    },

    accountType: {
      type: String,
      enum: ["saving", "current"],
      default: "saving",
    },

    balance: {
      type: Number,
      default: 0,
      min: [0, "Account balance cannot be negative"],
    },

    currency: {
      type: String,
      default: "INR",
    },

    status: {
      type: String,
      enum: ["active", "closed", "suspended"],
      default: "active",
    },
  },
  { timestamps: true },
);

accountSchema.index({ owner: 1, accountType: 1 }, { unique: true });

export default mongoose.model("Account", accountSchema);
