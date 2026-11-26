const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

let books = [
  { id: 1, title: 'Atomic Habits', author: 'James Clear' },
  { id: 2, title: 'Deep Work', author: 'Cal Newport' }
];

// BONUS: Search by author -> GET /books/search?author=James
app.get('/books/search', (req, res) => {
  const author = req.query.author;
  if (!author) return res.status(400).json({ message: 'Author query is required' });

  const result = books.filter(b =>
    b.author.toLowerCase().includes(author.toLowerCase())
  );
  res.json(result);
});

// Get all books
app.get('/books', (req, res) => {
  res.json(books);
});

// Get a single book
app.get('/books/:id', (req, res) => {
  const book = books.find(b => b.id == req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book);
});

// Add a new book (with BONUS validation)
app.post('/books', (req, res) => {
  const { title, author } = req.body;
  if (!title || !author) {
    return res.status(400).json({ message: 'Title and author are required' });
  }

  const newBook = {
    id: books.length ? books[books.length - 1].id + 1 : 1,
    title,
    author
  };
  books.push(newBook);
  res.status(201).json(newBook);
});

// Update a book's title
app.put('/books/:id', (req, res) => {
  const book = books.find(b => b.id == req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });

  book.title = req.body.title;
  res.json(book);
});

// Delete a book
app.delete('/books/:id', (req, res) => {
  const book = books.find(b => b.id == req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });

  books = books.filter(b => b.id != req.params.id);
  res.json({ message: 'Book deleted' });
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});