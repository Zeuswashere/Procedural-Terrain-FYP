const mongoose = require('mongoose');

const seedSchema = new mongoose.Schema(
  {
    index: {
      type: Number,
      required: true,
    },
    seed: {
      type: Number,
      required: true,
    },
  },
  {
    collection: 'Seed', // <-- Force Mongoose to use the "Seed" collection
  }
);

module.exports = mongoose.model('SeedModel', seedSchema);
