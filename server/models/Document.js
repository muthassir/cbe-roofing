import mongoose from 'mongoose';

const { Schema } = mongoose;
const schema = new Schema(
  {
    owner: { type: String, required: true, index: true }, // Firebase uid of the user who owns this document
    kind: { type: String, enum: ['qt', 'inv', 'mo'], required: true, index: true }, // quotation / invoice / material order
    no: { type: String, required: true, trim: true },
    name: { type: String, default: 'No name', trim: true },
    date: String,
    total: { type: Number, default: 0 },
    fields: { type: Schema.Types.Mixed, default: {} },
    items: { type: [Schema.Types.Mixed], default: [] }
  },
  { timestamps: true }
);
// Numbers are unique per user and kind, so two users can both have QT-001
schema.index({ owner: 1, kind: 1, no: 1 }, { unique: true });

export default mongoose.model('Document', schema);