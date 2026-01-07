import mongoose from "mongoose";

export const connectDB = async () => {
    await mongoose.connect('mongodb+srv://web86558_db_user:Moviebook12@cluster0.mjpr6ia.mongodb.net/MovieBook')
    .then(() => console.log('DB CONNECTED'))
}