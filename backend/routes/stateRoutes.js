const express = require('express');
const router = express.Router();
const State = require('../models/state.js');


// Fetch State
router.get('/:userId', async (req, res) => {
  try {
    const state = await State.findOne({ userId: req.params.userId });
    if (!state) return res.status(404).json({ message: 'State not found' });
    res.json(state);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Save or Update State
router.post('/', async (req, res) => {
  const { userId, nodes, edges } = req.body;
  try {
    const state = await State.findOneAndUpdate(
      { userId },
      { nodes, edges, timestamp: new Date() },
      { new: true, upsert: true }
    );
    res.json(state);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
