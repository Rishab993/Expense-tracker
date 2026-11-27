require("dotenv").config();

if (!process.env.MONGO_DB_URL) {
  throw new Error("MONGO_DB_URL must be configured");
}

if (
  !process.env.JWT_SECRET ||
  Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32
) {
  throw new Error("JWT_SECRET must be at least 32 bytes");
}

require("./src/config/security").getFrontendOrigin();
const app = require("./src/app");
const port = process.env.PORT || 3000;
const connectDB = require("./src/config/db");

const start_server = async () => {
  await connectDB();
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server is listening at port ${port}`);
  });
};
start_server();
