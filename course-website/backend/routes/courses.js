const express = require('express');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { requireAuth } = require('./auth');

const router = express.Router();

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  next();
}

// GET /api/courses  (public list, optional ?category= &level= &search=)
router.get('/', async (req, res) => {
  try {
    const { category, level, search } = req.query;
    const filter = { isPublished: true };
    if (category) filter.category = category;
    if (level) filter.level = level;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const courses = await Course.find(filter).sort({ createdAt: -1 });
    res.json({ courses });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/courses/mine  (logged-in user's enrolled courses)
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ user: req.user.id }).populate('course');
    res.json({ enrollments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/courses/:slug  (public single course)
router.get('/:slug', async (req, res) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json({ course });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/courses  (admin: create)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const course = await Course.create(req.body);
    res.status(201).json({ course });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/courses/:id  (admin: update)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json({ course });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/courses/:id  (admin: delete)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json({ message: 'Course deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
