// CONTROLLER: the logic for each route (uses the Book model)
import Book from '../models/Book.js';

// Escape special regex characters so user input is matched literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /books            -> all books
// GET /books?year=2022  -> books published in 2022 (bonus filter)
export const getBooks = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.year !== undefined) {
      const year = Number(req.query.year);
      if (!Number.isInteger(year)) {
        return res.status(400).json({ message: 'year must be a whole number' });
      }
      filter.publishedYear = year;
    }

    const books = await Book.find(filter).sort({ createdAt: -1 });
    res.json(books);
  } catch (err) {
    next(err);
  }
};

// GET /books/search?genre=fiction  (bonus search, case-insensitive)
export const searchBooks = async (req, res, next) => {
  try {
    const { genre } = req.query;
    if (!genre || !genre.trim()) {
      return res.status(400).json({ message: 'genre query parameter is required' });
    }

    const books = await Book.find({
      genre: { $regex: `^${escapeRegex(genre.trim())}$`, $options: 'i' },
    });
    res.json(books);
  } catch (err) {
    next(err);
  }
};

// GET /books/:id
export const getBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }
    res.json(book);
  } catch (err) {
    next(err);
  }
};

// POST /books
export const createBook = async (req, res, next) => {
  try {
    // req.body is undefined in Express 5 when no JSON body is sent -> fall back to {}
    const { title, author, publishedYear, genre } = req.body ?? {}; // only allowed fields
    const book = await Book.create({ title, author, publishedYear, genre });
    res.status(201).json(book);
  } catch (err) {
    next(err);
  }
};

// PUT /books/:id
export const updateBook = async (req, res, next) => {
  try {
    const { title, author, publishedYear, genre } = req.body ?? {};
    if ([title, author, publishedYear, genre].every((v) => v === undefined)) {
      return res.status(400).json({
        message: 'Send a JSON body with at least one field: title, author, publishedYear, genre',
      });
    }
    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      { title, author, publishedYear, genre },
      {
        returnDocument: 'after', // return the updated document (replaces deprecated `new: true` in Mongoose 9)
        runValidators: true, // apply schema rules (required, min, max) on update
      }
    );
    if (!updatedBook) {
      return res.status(404).json({ message: 'Book not found' });
    }
    res.json(updatedBook);
  } catch (err) {
    next(err);
  }
};

// DELETE /books/:id
export const deleteBook = async (req, res, next) => {
  try {
    const deletedBook = await Book.findByIdAndDelete(req.params.id);
    if (!deletedBook) {
      return res.status(404).json({ message: 'Book not found' });
    }
    res.json({ message: `Book with id ${req.params.id} deleted`, book: deletedBook });
  } catch (err) {
    next(err);
  }
};
