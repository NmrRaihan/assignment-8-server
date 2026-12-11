import { todayInDhaka } from "./utils.js";

// Keep this list identical to the one in the client's src/lib/constants.ts
export const EVENT_TYPES = [
  "Cleanup",
  "Plantation",
  "Donation",
  "Education",
  "Health Camp",
  "Awareness",
];

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Returns { data } when the input is fine, or { errors } keyed by field name. */
export function validateEventInput(body, currentDate) {
  const input = body ?? {};
  const data = {
    title: String(input.title ?? "").trim(),
    description: String(input.description ?? "").trim(),
    type: String(input.type ?? "").trim(),
    thumbnail: String(input.thumbnail ?? "").trim(),
    location: String(input.location ?? "").trim(),
    date: String(input.date ?? "").trim(),
  };

  const errors = {};

  if (data.title.length < 3 || data.title.length > 100) {
    errors.title = "Title must be 3 to 100 characters.";
  }
  if (data.description.length < 20 || data.description.length > 1000) {
    errors.description = "Description must be 20 to 1000 characters.";
  }
  if (!EVENT_TYPES.includes(data.type)) {
    errors.type = "Please choose an event type.";
  }
  if (!isHttpUrl(data.thumbnail)) {
    errors.thumbnail = "Please enter a valid image link starting with http:// or https://";
  }
  if (data.location.length < 3 || data.location.length > 120) {
    errors.location = "Location must be 3 to 120 characters.";
  }

  if (!isRealDate(data.date)) {
    errors.date = "Please choose a valid date.";
  } else if (data.date <= todayInDhaka() && data.date !== currentDate) {
    errors.date = "The event date must be in the future.";
  }

  return Object.keys(errors).length > 0 ? { errors } : { data };
}