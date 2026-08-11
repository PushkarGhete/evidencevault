import mongoose from 'mongoose';

// Backs atomic, gapless-enough sequence generation for human-readable IDs
// (e.g. CASE-2026-00001). One document per counter name.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

export default Counter;
