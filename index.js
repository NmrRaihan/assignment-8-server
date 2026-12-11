import "dotenv/config";
import express from "express";
import cors from "cors";
import { ObjectId } from "mongodb";
import { connectToMongoDB, events, joins } from "./db.js";
import { todayInDhaka } from "./utils.js";
import { verifyToken } from "./verifyToken.js";
import { validateEventInput } from "./validateEvent.js";

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({ origin: process.env.CLIENT_URL?.replace(/\/$/, "") }));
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

// Has the logged-in user already joined this event?
app.get("/events/:id/joined", verifyToken, async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) {
    return res.send({ joined: false });
  }

  const joined = await joins.findOne({
    eventId: new ObjectId(id),
    userEmail: req.user.email,
  });
  res.send({ joined: Boolean(joined) });
});

// Join an event. The user comes from the token, so nobody can join as someone else.
app.post("/events/:id/join", verifyToken, async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) {
    return res.status(404).send({ msg: "Event not found" });
  }

  const event = await events.findOne({ _id: new ObjectId(id) });
  if (!event) {
    return res.status(404).send({ msg: "Event not found" });
  }
  if (event.date < todayInDhaka()) {
    return res.status(400).send({ msg: "This event has already taken place." });
  }

  try {
    await joins.insertOne({
      eventId: event._id,
      userEmail: req.user.email,
      userName: req.user.name,
      joinedAt: new Date(),
    });
  } catch (err) {
    // 11000 = the unique index on (eventId, userEmail) said "already there"
    if (err.code === 11000) {
      return res.status(409).send({ msg: "You have already joined this event." });
    }
    throw err;
  }

  res.status(201).send({ joined: true });
});

// Every event the logged-in user joined, in event-date order.
app.get("/joined-events", verifyToken, async (req, res) => {
  const joined = await joins
    .aggregate([
      { $match: { userEmail: req.user.email } },
      {
        $lookup: {
          from: "events",
          localField: "eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      { $unwind: "$event" },
      {
        $replaceRoot: {
          newRoot: { $mergeObjects: ["$event", { joinedAt: "$joinedAt" }] },
        },
      },
      { $sort: { date: 1 } },
    ])
    .toArray();

  res.send(joined);
});


app.get("/my-events", verifyToken, async (req, res) => {
  const mine = await events
    .find({ createdBy: req.user.email })
    .sort({ createdAt: -1 })
    .toArray();
  res.send(mine);
});

app.put("/events/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) {
    return res.status(404).send({ msg: "Event not found" });
  }

  const event = await events.findOne({ _id: new ObjectId(id) });
  if (!event) {
    return res.status(404).send({ msg: "Event not found" });
  }
  if (event.createdBy !== req.user.email) {
    return res.status(403).send({ msg: "You can only edit your own events." });
  }

  const { data, errors } = validateEventInput(req.body, event.date);
  if (errors) {
    return res
      .status(400)
      .send({ msg: "Please check the form and try again.", errors });
  }

  await events.updateOne(
    { _id: event._id },
    { $set: { ...data, updatedAt: new Date() } },
  );
  res.send({ ...event, ...data });
});


app.delete("/events/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) {
    return res.status(404).send({ msg: "Event not found" });
  }

  const event = await events.findOne({ _id: new ObjectId(id) });
  if (!event) {
    return res.status(404).send({ msg: "Event not found" });
  }
  if (event.createdBy !== req.user.email) {
    return res.status(403).send({ msg: "You can only delete your own events." });
  }

  await events.deleteOne({ _id: event._id });
  await joins.deleteMany({ eventId: event._id });
  res.send({ deleted: true });
});

await connectToMongoDB();

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});