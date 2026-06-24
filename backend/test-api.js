require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./src/utils/db');
const User = require('./src/models/User');

const runValidation = async () => {
  console.log('🏁 Starting MERN API Validation Script...');
  
  // 1. Test database connection
  try {
    await connectDB();
    console.log('✅ Database connection test: PASSED');
  } catch (error) {
    console.error('❌ Database connection test: FAILED', error.message);
    process.exit(1);
  }

  // 2. Test User Model, Pre-save Hook and password hashing
  try {
    // Clean database first
    await User.deleteMany({});
    
    const testUser = new User({
      username: 'test_student',
      email: 'student@test.com',
      password: 'password123'
    });

    await testUser.save();
    console.log('✅ User schema & save operation: PASSED');

    // Fetch user and test password matching
    const fetchedUser = await User.findOne({ email: 'student@test.com' });
    if (!fetchedUser) {
      throw new Error('Could not retrieve created user.');
    }

    const isMatch = await fetchedUser.comparePassword('password123');
    if (!isMatch) {
      throw new Error('Password verification comparison failed.');
    }
    console.log('✅ Password hashing & comparePassword method: PASSED');

    const isWrongMatch = await fetchedUser.comparePassword('wrong_password');
    if (isWrongMatch) {
      throw new Error('Security flaw: matched incorrect password.');
    }
    console.log('✅ Security guard check: PASSED');

    // Cleanup
    await User.deleteOne({ _id: fetchedUser._id });
    console.log('✅ Document cleanup operation: PASSED');

  } catch (error) {
    console.error('❌ User authentication logic test: FAILED', error.message);
    await disconnectDB();
    process.exit(1);
  }

  // 3. Close database and stop memory server
  try {
    await disconnectDB();
    console.log('✅ Database disconnection test: PASSED');
    console.log('🎉 ALL BACKEND SYSTEMS GREEN. Validation script passed successfully.');
  } catch (error) {
    console.error('❌ Database shutdown: FAILED', error.message);
    process.exit(1);
  }
};

runValidation();
