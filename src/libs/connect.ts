import mongoose from 'mongoose'

export default async function connect() {
  try {
    await mongoose.connect(process.env.DATABASE, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    })
    console.log('MongoDB connected')
  } catch (err) {
    console.error('MongoDB connection error:', err.message)
    process.exit(1) // يوقف السيرفر لو فيه مشكلة
  }
}
