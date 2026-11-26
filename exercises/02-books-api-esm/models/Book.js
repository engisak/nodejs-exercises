// MODEL: defines what a book looks like and talks to MongoDB
import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
    },
    publishedYear: {
      type: Number,
      min: [0, 'Published year cannot be negative'],
      max: [new Date().getFullYear(), 'Published year cannot be in the future'],
    },
    genre: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

const Book = mongoose.model('Book', bookSchema);
export default Book;
