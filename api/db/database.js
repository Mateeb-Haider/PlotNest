import mongoose from "mongoose";

// Reuse one connection across requests (and across serverless invocations).
let connectionPromise = null;

mongoose.connection.on("disconnected", () => {
  console.log("MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  console.error("MongoDB connection error:", err.message);
});

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!process.env.MONGO) {
    throw new Error("MONGO connection string is not set in api/.env");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGO, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn.connection;
      })
      .catch((err) => {
        // Allow the next request to try again instead of caching the failure.
        connectionPromise = null;
        const error = new Error(
          `Database unavailable: ${err.message}. Check MONGO in api/.env.`
        );
        error.statusCode = 503;
        throw error;
      });
  }

  return connectionPromise;
};

export default connectDatabase;
