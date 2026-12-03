import "dotenv/config";
import express from "express";
import cors from "cors";
import { ObjectId } from "mongodb";
import { connectToMongoDB, events } from "./db.js";

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());


const todayInDhaka = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

app.get("/", (req, res) => {
  res.send("Hello World from PH..");
});


app.get("/events", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 0, 50);

  let cursor = events.find({ date: { $gte: todayInDhaka() } }).sort({ date: 1 });
  if (limit > 0) cursor = cursor.limit(limit);

  res.send(await cursor.toArray());
});

app.get("/events/:id", async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) {
    return res.status(404).send({ msg: "Event not found" });
  }

  const event = await events.findOne({ _id: new ObjectId(id) });
  if (!event) {
    return res.status(404).send({ msg: "Event not found" });
  }
  res.send(event);
});

await connectToMongoDB();

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});