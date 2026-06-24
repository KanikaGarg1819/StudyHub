const mongoose = require('mongoose');

let mongoServer = null;

const connectDB = async () => {
  try {
    let dbUrl = process.env.MONGODB_URI;

    if (!dbUrl) {
      // Only load mongodb-memory-server when no Atlas URI is provided (local dev only)
      console.log('No MONGODB_URI environment variable found. Starting in-memory MongoDB server...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create({
        instance: {
          ip: '127.0.0.1' // Bind specifically to localhost to bypass Windows dynamic port block list
        }
      });
      dbUrl = mongoServer.getUri();
      console.log(`In-memory MongoDB Server started at: ${dbUrl}`);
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
