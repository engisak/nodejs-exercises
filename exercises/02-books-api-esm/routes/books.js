// ROUTES: map each URL + HTTP method to a controller function
import express from 'express';
import {
  getBooks,
  searchBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
} from '../controllers/booksController.js';

const router = express.Router();

router.get('/', getBooks);
router.get('/search', searchBooks); // must come BEFORE '/:id', otherwise "search" is treated as an id
router.get('/:id', getBook);
router.post('/', createBook);
router.put('/:id', updateBook);
router.delete('/:id', deleteBook);

export default router;
