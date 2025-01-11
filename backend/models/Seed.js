const mongoose = require('mongoose');

const SeedSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  seed: { type: Number, required: true, default: 12345 },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Seed', SeedSchema);
