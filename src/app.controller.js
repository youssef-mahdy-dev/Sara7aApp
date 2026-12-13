import authRouter from "./modules/auth/auth.controller.js";
import userRouter from "./modules/user/user.controller.js";
import messageRouter from "./modules/message/message.controller.js";
import cors from "cors";
import { globalErrorHandler } from "./utils/error.handler.utils.js";
import connectDB from "./DB/connection.js";

import path from "path";
import { attachRouterWithLogger } from "./utils/logger/logger.util.js";
import { corsOptions } from "./utils/cors/cors.util.js";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const bootstrap = async (app, express) => {
  app.use(express.json());

  app.use(helmet());
  app.use(cors(corsOptions()));

  app.use("/uploads", express.static(path.resolve("src/uploads")));



const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  statusCode: 429,
  message: {
    statusCode: 429,
    message: "Too Many Requests, Please try again later",
  },
  legacyHeaders: false,
  standardHeaders: "draft-7",
});

app.use("/api/v1/auth", limiter);

  // app.use(limiter);
  await connectDB();

  app.get("/", (req, res) => {
    return res.status(200).json({ message: " Hello from global handler" });
  });

  attachRouterWithLogger(app, "/api/v1/auth", authRouter, "auth.log");

  attachRouterWithLogger(app, "/api/v1/user", userRouter, "users.log");

  attachRouterWithLogger(app, "/api/v1/message", messageRouter, "messages.log");

  app.all("/*dummy", (req, res) => {
    return res.status(404).json({ message: "Not Found Handler!!!" });
  });

  app.use(globalErrorHandler);
};

export default bootstrap;
