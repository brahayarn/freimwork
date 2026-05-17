import mongoose from 'mongoose';

function toDevice(doc) {
  if (!doc) return null;
  const { _id, __v, ...rest } = doc;
  return { id: String(_id), ...rest };
}

export function createDeviceRepository({ Item }) {
  return {
    async findAll(filter = {}) {
      const docs = await Item.find(filter).sort({ _id: 1 }).lean();
      return docs.map(toDevice);
    },

    async *iterateAll(filter = {}) {
      for await (const doc of Item.find(filter).sort({ _id: 1 }).lean().cursor()) {
        yield toDevice(doc);
      }
    },

    async findById(id) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await Item.findById(id).lean();
      return toDevice(doc);
    },

    async create(data) {
      const doc = await Item.create({
        device: data.device?.trim(),
        room: data.room?.trim(),
        status: data.status ?? 'off',
        description: data.description ?? '',
        image: data.image ?? null,
      });
      return toDevice(doc.toObject());
    },

    async update(id, data) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await Item.findByIdAndUpdate(
        id,
        { $set: data },
        { new: true, runValidators: true }
      ).lean();
      return toDevice(doc);
    },

    async remove(id) {
      if (!mongoose.isValidObjectId(id)) return false;
      const res = await Item.findByIdAndDelete(id);
      return Boolean(res);
    },

    async count() {
      return Item.countDocuments();
    },

    async clear() {
      await Item.deleteMany({});
    },

    async bulkInsert(items) {
      const prepared = items.map((d) => ({
        device: d.device?.trim() ?? d.device,
        room: d.room?.trim() ?? d.room,
        status: d.status ?? 'off',
        description: d.description ?? '',
        image: d.image ?? null,
      }));
      const docs = await Item.insertMany(prepared);
      return docs.map((doc) => toDevice(doc.toObject()));
    },
  };
}
