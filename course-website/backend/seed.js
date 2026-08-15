/**
 * One-off script to seed sample courses and an admin account.
 * Run with: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');

const sampleCourses = [
  {
    title: 'Build a REST API with Node and Express',
    slug: 'build-a-rest-api',
    description: 'Design and ship a production-style REST API: routing, auth, validation, and a database.',
    price: 1499,
    discountPrice: 999,
    category: 'Backend',
    level: 'Beginner',
    instructor: 'Aditi Rao',
    duration: '6h 20m',
    syllabus: ['Setting up Express', 'Routing and middleware', 'Connecting MongoDB', 'JWT authentication', 'Deploying the API'],
  },
  {
    title: 'Windows Desktop Tools with Python and Tkinter',
    slug: 'python-tkinter-desktop-tools',
    description: 'Build practical Windows utilities with a real GUI, from a system tray app to a resource monitor.',
    price: 1299,
    category: 'Desktop apps',
    level: 'Intermediate',
    instructor: 'Rohit Verma',
    duration: '5h 45m',
    syllabus: ['Tkinter fundamentals', 'Building the UI', 'System integration', 'Packaging as an .exe'],
  },
  {
    title: 'Ship a Full-Stack Payments Flow',
    slug: 'ship-a-payments-flow',
    description: 'Integrate a real payment gateway end to end: order creation, checkout, and webhook verification.',
    price: 1999,
    discountPrice: 1499,
    category: 'Backend',
    level: 'Advanced',
    instructor: 'Sneha Iyer',
    duration: '7h 10m',
    syllabus: ['Payment gateway basics', 'Creating orders', 'Verifying signatures', 'Handling failures and refunds'],
  },
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  for (const courseData of sampleCourses) {
    await Course.findOneAndUpdate({ slug: courseData.slug }, courseData, { upsert: true });
  }
  console.log(`Seeded ${sampleCourses.length} courses`);

  const adminEmail = 'admin@buildpath.dev';
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'Admin',
      email: adminEmail,
      password: 'admin123',
      role: 'admin',
    });
    console.log(`Created admin user: ${adminEmail} / admin123`);
  } else {
    console.log('Admin user already exists');
  }

  await mongoose.disconnect();
  console.log('Done');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
