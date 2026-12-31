import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log(`MongoDB Connected: ${connection.connection.host}`);
  } catch (error) {
    console.error("\nMONGODB CONNECTION DIAGNOSTICS");
    console.error("Error:", error.name);
    console.error("Message:", error.message);

    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.log("\nServer:", address);
        console.log("Server type:", server.type);
        console.log(
          "Server error:",
          server.error?.message || "No specific error reported",
        );
      }
    }

    process.exit(1);
  }
};

export default connectDB;
