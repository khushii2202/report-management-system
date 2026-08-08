import express, { Application } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import config from "./config/db";
import routes from "./routes";
import errorHandler from "./helpers/errorHandler";
import tenantMiddleware from "./middlewares/tenantMiddleware";
import authMiddleware from "./middlewares/authMiddleware";
import { asyncMiddleware } from "./utils/asyncMiddleware";

const app: Application = express();

app.use(
  cors({
    origin: [config.clientUrl, "http://127.0.0.1:5173", "http://localhost:5173"],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(authMiddleware);
app.use(asyncMiddleware(tenantMiddleware));

app.use(routes);

app.use(errorHandler);

export default app;
