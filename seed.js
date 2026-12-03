import { client, events } from "./db.js";

const SAMPLE_OWNER = "sample@example.com";

const dhakaDate = (daysFromNow) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000),
  );

const sample = [
  {
    title: "Winter Clothes Distribution",
    description:
      "We are collecting and handing out warm clothes to families who sleep outdoors during the cold months. Bring any clean winter clothing you can spare.",
    type: "Donation",
    thumbnail: "https://picsum.photos/seed/winter/800/500",
    location: "Mirpur 10, Dhaka",
    date: dhakaDate(5),
  },
  {
    title: "Blanket Distribution for the Needy",
    description:
      "Volunteers will walk through the neighbourhood and give blankets to people who need them most. Meet at the main gate at the start time.",
    type: "Donation",
    thumbnail: "https://picsum.photos/seed/blanket/800/500",
    location: "Mohammadpur, Dhaka",
    date: dhakaDate(9),
  },
  {
    title: "Lake Side Cleanup Drive",
    description:
      "Join us to clear plastic and litter from the lake side. Gloves and bags are provided, and refreshments are served afterwards.",
    type: "Cleanup",
    thumbnail: "https://picsum.photos/seed/cleanup/800/500",
    location: "Dhanmondi Lake, Dhaka",
    date: dhakaDate(14),
  },
  {
    title: "Community Tree Plantation",
    description:
      "Help us plant fruit and shade trees in the school grounds. No experience needed, we will show you how.",
    type: "Plantation",
    thumbnail: "https://picsum.photos/seed/trees/800/500",
    location: "Uttara Sector 7, Dhaka",
    date: dhakaDate(20),
  },
];

await events.deleteMany({ createdBy: SAMPLE_OWNER });

await events.insertMany(
  sample.map((event) => ({
    ...event,
    createdBy: SAMPLE_OWNER,
    createdByName: "Sample Organizer",
    createdAt: new Date(),
  })),
);

console.log(`Seeded ${sample.length} sample events`);
await client.close();