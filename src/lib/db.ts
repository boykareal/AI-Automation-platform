import mongoose from "mongoose";

interface MongooseCache {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
    mongooseCache?: MongooseCache;
};

const cached: MongooseCache = globalForMongoose.mongooseCache ?? {
    conn: null,
    promise: null,
};
globalForMongoose.mongooseCache = cached;

const connectDB = async () => {
    if (cached.conn) {
        return cached.conn;
    }

    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error("MONGODB_URI environment variable is not defined");
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(mongoUri)
            .then((mongooseInstance) => {
                console.log("Db connected");
                return mongooseInstance;
            })
            .catch((error) => {
                cached.promise = null;
                console.log("DB Error", error);
                throw error;
            });
    }

    cached.conn = await cached.promise;
    return cached.conn;
};

export default connectDB;
