import mongoose from "mongoose";

export default async function dbConenct() {
    await mongoose.connect(String(process.env.MONGO_URI))
    console.log("MongoDb connected successfully")
}