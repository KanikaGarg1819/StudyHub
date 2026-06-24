const mongoose = require('mongoose');

let mongoServer = null;

const connectDB = async () => {
  try {
    let dbUrl = process.env.MONGODB_URI;

    if (!dbUrl) {
      // In production, MONGODB_URI must be set. In local dev, fall back to in-memory server.
      try {
        console.log('No MONGODB_URI environment variable found. Attempting to start in-memory MongoDB server...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create({
          instance: {
            ip: '127.0.0.1'
          }
        });
        dbUrl = mongoServer.getUri();
        console.log(`In-memory MongoDB Server started at: ${dbUrl}`);
      } catch (memError) {
        console.error('FATAL: MONGODB_URI is not set and mongodb-memory-server is not available.');
        console.error('Please set MONGODB_URI environment variable with your MongoDB Atlas connection string.');
        console.error('Example: mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/studyhub');
        process.exit(1);
      }
    }

    const conn = await mongoose.connect(dbUrl);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('Database disconnected successfully.');
  } catch (error) {
    console.error('Error during database disconnection:', error.message);
  }
};

module.exports = { connectDB, disconnectDB };
