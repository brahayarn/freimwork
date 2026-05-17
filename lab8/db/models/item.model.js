import mongoose from 'mongoose';
import { ALLOWED_STATUSES } from '#constants';

const itemSchema = new mongoose.Schema(
  {
    device: { type: String, required: true, trim: true },
    status: { type: String, enum: ALLOWED_STATUSES, default: 'off' },
    room: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    image: { type: String, default: null },
  },
  {
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

export const Item = mongoose.model('Item', itemSchema);
