import "dotenv/config";
import { MongoClient } from "mongodb";

export const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db("social_events");

export const events = db.collection("events");
export const joins = db.collection("joins");

export async function connectToMongoDB() {
  try {
    await client.connect();
    // One join per person per event, enforced by the database itself.
    await joins.createIndex({ eventId: 1, userEmail: 1 }, { unique: true });
    console.log("You successfully connected to MongoDB!");
  } catch (err) {
    console.dir(err);
    process.exit(1);
  }
}