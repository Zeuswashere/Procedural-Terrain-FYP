const express = require('express');
const router = express.Router();
const Seed = require('../models/Seed');

// Fetch Seed
router.get('/:userId', async (req, res) => {
  try {
    const seed = await Seed.findOne({ userId: req.params.userId });
    if (!seed) return res.status(404).json({ message: 'Seed not found' });
    res.json(seed);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Save or Update Seed
router.post('/', async (req, res) => {
  const { userId, seed } = req.body;
  try {
    const updatedSeed = await Seed.findOneAndUpdate(
      { userId },
      { seed, timestamp: new Date() },
      { new: true, upsert: true }
    );
    res.json(updatedSeed);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
