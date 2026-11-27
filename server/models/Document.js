import mongoose from 'mongoose';

const { Schema } = mongoose;
const schema = new Schema(
  {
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
schema.index({ kind: 1, no: 1 }, { unique: true });

export default mongoose.model('Document', schema);
