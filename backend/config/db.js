const mongoose = require('mongoose');

// Set strictQuery to true to suppress the deprecation warning
mongoose.set('strictQuery', true);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB Connection Error:');
    console.error(`Error Message: ${error.message}`);
    console.error('Error Details:', error);
    process.exit(1);
  }
};

module.exports = connectDB;
