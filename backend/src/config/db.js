
const mongoose = require("mongoose");

// Reuse MongoDB connection across Vercel serverless invocations
let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = {
        conn: null,
        promise: null,
    };
}

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is not configured.");
    }

    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(process.env.MONGO_URI)
            .then((mongooseInstance) => {
                console.log("MongoDB Connected Successfully!");
                return mongooseInstance;
            })
            .catch((error) => {
                cached.promise = null;
                console.error("MongoDB Connection Failed:", error.message);
                throw error;
            });
    }

    cached.conn = await cached.promise;
    return cached.conn;
};

module.exports = connectDB;
