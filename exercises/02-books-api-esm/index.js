import 'dotenv/config'; // must be the FIRST import: loads .env before any other module runs
import express from 'express';
import mongoose from 'mongoose';

import bookRoutes from './routes/books.js'; // note: local files need the .js extension in ESM
import errorHandler from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 4000;

// Parse JSON request bodies
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Books API is running' });
});

app.use('/books', bookRoutes);

// Unknown routes -> 404
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
});

// Error handler must be registered last
app.use(errorHandler);

// Start the server only after the database connection succeeds
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });
