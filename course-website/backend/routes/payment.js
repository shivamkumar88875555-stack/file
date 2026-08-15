const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Enrollment = require('../models/Enrollment');
const { requireAuth } = require('./auth');

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// POST /api/payment/create-order  { courseId }
router.post('/create-order', requireAuth, async (req, res) => {
  try {
    const { courseId } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const amountInPaise = Math.round((course.discountPrice ?? course.price) * 100);

    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    });

    const order = await Order.create({
      user: req.user.id,
      course: course._id,
      amount: amountInPaise,
      razorpayOrderId: razorpayOrder.id,
      status: 'created',
    });

    res.status(201).json({
      orderId: razorpayOrder.id,
      amount: amountInPaise,
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID,
      dbOrderId: order._id,
      course: { id: course._id, title: course.title },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payment/verify
// body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
router.post('/verify', requireAuth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id, user: req.user.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      order.status = 'failed';
      await order.save();
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    order.status = 'paid';
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;
    await order.save();

    const enrollment = await Enrollment.findOneAndUpdate(
      { user: req.user.id, course: order.course },
      { user: req.user.id, course: order.course, order: order._id },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: 'Payment verified, enrollment complete', enrollment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
