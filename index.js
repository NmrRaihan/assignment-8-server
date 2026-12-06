import "dotenv/config";
import express from "express";
import cors from "cors";
import { ObjectId } from "mongodb";
import { connectToMongoDB, events } from "./db.js";
import { todayInDhaka } from "./utils.js";
import { verifyToken } from "./verifyToken.js";
import { validateEventInput } from "./validateEvent.js";

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello World from PH..");
});

// Upcoming events only, soonest first. The home page asks for ?limit=6.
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

// Any logged-in user can create an event. The owner comes from the verified
// token, never from the request body, so nobody can create events as someone else.
app.post("/events", verifyToken, async (req, res) => {
  const { data, errors } = validateEventInput(req.body);
  if (errors) {
    return res
      .status(400)
      .send({ msg: "Please check the form and try again.", errors });
  }

  const event = {
    ...data,
    createdBy: req.user.email,
    createdByName: req.user.name,
    createdAt: new Date(),
  };

  const result = await events.insertOne(event);
  res.status(201).send({ _id: result.insertedId, ...event });
});

await connectToMongoDB();

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});