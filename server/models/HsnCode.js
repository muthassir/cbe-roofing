import mongoose from 'mongoose';

const { Schema } = mongoose;
const schema = new Schema(
  {
    owner: { type: String, required: true, index: true }, // Firebase uid
    type: { type: String, enum: ['HSN', 'SAC'], default: 'HSN' }, // goods = HSN, services = SAC
    code: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    gstRate: { type: Number, min: 0, max: 100, default: null } // optional, shown as a hint in the dropdown
  },
  { timestamps: true }
);
schema.index({ owner: 1, code: 1 }, { unique: true });

export default mongoose.model('HsnCode', schema);