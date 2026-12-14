import mongoose from "mongoose";

const processedTransitionSchema = new mongoose.Schema(
  {
    transitionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
      immutable: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("ProcessedTransition", processedTransitionSchema);
