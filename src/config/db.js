const mongoose = require("mongoose");

const dbConnect = async () => {
  try {
    await mongoose.connect(process.env.MONGO_DB_URL);
    console.log("DB Connected successfully");
  } catch {
    console.error("DB connection failed");
    process.exit(1);
  }
};
module.exports = dbConnect;
