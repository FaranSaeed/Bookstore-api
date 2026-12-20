const express = require('express');
const mongoose = require('mongoose');
const Book = require('../models/Book');
const router = express.Router();

// Check that the ID is a valid MongoDB ObjectId
const validId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid book ID' });
  }
  next();
};

// Validate required fields (POST needs all, PUT only checks what is sent)
const validateBook = (isUpdate) => (req, res, next) => {
  const { title, author, price } = req.body;
  const errors = [];

  if (!isUpdate || title !== undefined)
    if (!title || !String(title).trim()) errors.push('title is required');
  if (!isUpdate || author !== undefined)
    if (!author || !String(author).trim()) errors.push('author is required');
  if (!isUpdate || price !== undefined)
    if (price === undefined || price === '' || isNaN(price) || Number(price) < 0)
      errors.push('price is required and must be a non-negative number');

  if (errors.length) return res.status(400).json({ success: false, errors });
  next();
};

// GET /api/books  (search + pagination)
router.get('/', async (req, res, next) => {
  try {
    const { author, genre, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (author) filter.author = { $regex: author, $options: 'i' };
    if (genre)  filter.genre  = { $regex: genre,  $options: 'i' };

    const pageNum  = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 100);

    const total = await Book.countDocuments(filter);
    const books = await Book.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      count: books.length,
      data: books
    });
  } catch (err) { next(err); }
});

// GET /api/books/:id
router.get('/:id', validId, async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ success: false, message: 'Book not found' });
    res.status(200).json({ success: true, data: book });
  } catch (err) { next(err); }
});

// POST /api/books
router.post('/', validateBook(false), async (req, res, next) => {
  try {
    const book = await Book.create(req.body);
    res.status(201).json({ success: true, data: book });
  } catch (err) { next(err); }
});

// PUT /api/books/:id
router.put('/:id', validId, validateBook(true), async (req, res, next) => {
  try {
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!book) return res.status(404).json({ success: false, message: 'Book not found' });
    res.status(200).json({ success: true, data: book });
  } catch (err) { next(err); }
});

// DELETE /api/books/:id
router.delete('/:id', validId, async (req, res, next) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ success: false, message: 'Book not found' });
    res.status(200).json({ success: true, message: 'Book deleted successfully' });
  } catch (err) { next(err); }
});

module.exports = router;