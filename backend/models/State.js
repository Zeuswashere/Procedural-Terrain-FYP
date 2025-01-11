const mongoose = require('mongoose');

const StateSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  nodes: { type: Array, default: [] },
  edges: { type: Array, default: [] },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('State', StateSchema);
