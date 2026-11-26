const express = require('express');
const router = express.Router();
const {
  getBooks,
  searchBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
} = require('../controllers/booksController');

router.get('/', getBooks);
router.get('/search', searchBooks); // must come BEFORE '/:id', otherwise "search" is treated as an id
router.get('/:id', getBook);
router.post('/', createBook);
router.put('/:id', updateBook);
router.delete('/:id', deleteBook);

module.exports = router;
