const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const Notification = require('../models/Notification');
const Invoice = require('../models/Invoice');
const Transaction = require('../models/Transaction');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Plan.deleteMany({});
    await Subscription.deleteMany({});
    await Notification.deleteMany({});
    await Invoice.deleteMany({});
    await Transaction.deleteMany({});
    console.log('Cleared existing data');

    // Create admin user
    const adminPass = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      passwordHash: adminPass,
      role: 'admin',
    });
    console.log('Created admin user: admin@test.com / admin123');

    // Create regular user
    const userPass = await bcrypt.hash('user123', 10);
    const user = await User.create({
      name: 'John Doe',
      email: 'user@test.com',
      passwordHash: userPass,
      role: 'user',
    });
    console.log('Created regular user: user@test.com / user123');

    // Create another regular user
    const user2Pass = await bcrypt.hash('user456', 10);
    const user2 = await User.create({
      name: 'Jane Smith',
      email: 'jane@test.com',
      passwordHash: user2Pass,
      role: 'user',
    });
    console.log('Created regular user: jane@test.com / user456');

    // Create plans
    const basicPlan = await Plan.create({
      name: 'Basic',
      description: 'Perfect for individuals getting started. Includes essential features to manage your subscriptions effectively.',
      price: 9.99,
      durationDays: 30,
      features: ['Up to 5 projects', 'Basic analytics', 'Email support', '1 GB storage'],
      isActive: true,
      createdBy: admin._id,
    });

    const proPlan = await Plan.create({
      name: 'Professional',
      description: 'Ideal for growing teams. Unlock advanced features, priority support, and more storage for your needs.',
      price: 29.99,
      durationDays: 30,
      features: ['Unlimited projects', 'Advanced analytics', 'Priority support', '10 GB storage', 'API access', 'Custom integrations'],
      isActive: true,
      createdBy: admin._id,
    });

    const enterprisePlan = await Plan.create({
      name: 'Enterprise',
      description: 'For large organizations requiring full control. Get dedicated support, custom features, and unlimited resources.',
      price: 99.99,
      durationDays: 30,
      features: ['Unlimited everything', 'Dedicated account manager', '24/7 phone support', 'Unlimited storage', 'Custom API', 'SLA guarantee', 'White-label option'],
      isActive: true,
      createdBy: admin._id,
    });

    console.log('Created 3 plans: Basic, Professional, Enterprise');

    console.log('\n✅ Database seeded successfully!');
    console.log('\nTest credentials:');
    console.log('  Admin: admin@test.com / admin123');
    console.log('  User:  user@test.com / user123');
    console.log('  User:  jane@test.com / user456');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();

