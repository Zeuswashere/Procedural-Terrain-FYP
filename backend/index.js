require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const SeedModel = require('./models/Seed');


const app = express();
const PORT = 5000;

// Connect to MongoDB Atlas
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Connection feedback
const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB Atlas');
});

// Basic route
app.get('/', (req, res) => {
  res.send('Hello world!');
});

/**
 * GET /seeds
 * Returns all documents in the "seeds" collection.
 */
app.get('/seeds', async (req, res) => {
  try {
    const allSeeds = await SeedModel.find();
    res.json(allSeeds);
  } catch (error) {
    console.error('Error fetching seeds:', error);
    res.status(500).json({ message: 'Failed to get seeds' });
  }
});


// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
