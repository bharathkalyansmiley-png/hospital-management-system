import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema({
  category: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: "" },
  amount: { type: Number, required: true, min: 0 },
  paidBy: { type: String, trim: true, default: "" }
}, { timestamps: true });

export default mongoose.model("Expense", expenseSchema);
