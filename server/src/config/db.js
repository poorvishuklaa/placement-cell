import mongoose from 'mongoose';

export async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  // Make sure the indexes declared in the schemas exist (unique email, register number...)
  await mongoose.connection.syncIndexes();
  return mongoose.connection;
}

export const disconnectDB = () => mongoose.disconnect();
