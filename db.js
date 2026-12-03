import "dotenv/config";
import { MongoClient } from "mongodb";

export const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db("social_events");

export const events = db.collection("events");
export const joins = db.collection("joins");

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
  } catch (err) {
    console.dir(err);
    process.exit(1);
  }
}