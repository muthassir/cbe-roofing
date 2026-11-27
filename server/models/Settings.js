import mongoose from 'mongoose';

const { Schema } = mongoose;
// Single-document collection (key = "main") holding the business profile and preferences
const schema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    company: { type: Schema.Types.Mixed, default: {} },
    defaults: { type: Schema.Types.Mixed, default: {} },
    theme: { type: String, enum: ['classic', 'dark', 'light'], default: 'classic' }
  },
  { timestamps: true }
);

export default mongoose.model('Settings', schema);
