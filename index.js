const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:8081', 'http://192.168.1.19:3000', 'http://192.168.1.19:5000', 'http://192.168.1.19:8080', 'http://192.168.1.19:8081'],
  credentials: true
}));
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/farmers', require('./routes/farmerRoutes'));
app.use('/api/ledger', require('./routes/ledgerRoutes'));
app.use('/api/crops', require('./routes/cropRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/farmer-expenses', require('./routes/farmerExpenseRoutes'));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Start server
const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`Server is running on http://192.168.1.19:${PORT}`);
  console.log(`Local access: http://localhost:${PORT}`);
});
