import Counter from '../models/Counter.js';

/**
 * Atomically increments and returns the next sequence number for `counterName`.
 * Uses findOneAndUpdate with $inc + upsert, which MongoDB guarantees is atomic,
 * so concurrent requests never receive the same sequence value.
 */
async function nextSequence(counterName) {
  const counter = await Counter.findByIdAndUpdate(
    counterName,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
}

function pad(num, size) {
  return String(num).padStart(size, '0');
}

export async function generateCaseId() {
  const year = new Date().getFullYear();
  const seq = await nextSequence(`case-${year}`);
  return `CASE-${year}-${pad(seq, 5)}`;
}

export async function generateEvidenceId() {
  const year = new Date().getFullYear();
  const seq = await nextSequence(`evidence-${year}`);
  return `EVD-${year}-${pad(seq, 6)}`;
}

export async function generateReportId() {
  const year = new Date().getFullYear();
  const seq = await nextSequence(`report-${year}`);
  return `RPT-${year}-${pad(seq, 5)}`;
}

export async function generateEventId() {
  const seq = await nextSequence('custody-event');
  return `EVT-${pad(seq, 8)}`;
}
