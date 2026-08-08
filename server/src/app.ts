import express, { Application } from "express";
import cors from "cors";
import config from "./config/db";
import routes from "./routes";
import errorHandler from "./helpers/errorHandler";

const app: Application = express();

app.use(
  cors({
    origin: config.clientUrl,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(routes);

app.use(errorHandler);

export default app;
