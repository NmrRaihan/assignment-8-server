import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectToMongoDB } from "./db.js";

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello World from PH..");
});

await connectToMongoDB();

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});