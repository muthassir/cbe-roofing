import mongoose from 'mongoose';

const { Schema } = mongoose;
// One document per user holding their business profile and preferences
const schema = new Schema(
  {
    owner: { type: String, required: true, unique: true }, // Firebase uid
    company: { type: Schema.Types.Mixed, default: {} },
    defaults: { type: Schema.Types.Mixed, default: {} },
    theme: { type: String, enum: ['classic', 'dark', 'light'], default: 'classic' }
  },
  { timestamps: true }
);

export default mongoose.model('Settings', schema);