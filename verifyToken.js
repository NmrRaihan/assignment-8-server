import "dotenv/config";
import { createRemoteJWKSet, jwtVerify } from "jose";

const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
if (!clientUrl) {
  throw new Error("CLIENT_URL is missing from the .env file");
}

// The client app publishes its public signing keys here. jose downloads them
// once and keeps them in memory.
const JWKS = createRemoteJWKSet(new URL(`${clientUrl}/api/auth/jwks`));

export async function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).send({ msg: "Unauthorized! Please log in." });
  }

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: clientUrl,
      audience: clientUrl,
    });

    if (typeof payload.email !== "string") {
      return res.status(401).send({ msg: "Unauthorized! Invalid token." });
    }

    // From here on, routes trust this and never the request body.
    req.user = { email: payload.email, name: payload.name };
    next();
  } catch {
    return res.status(401).send({ msg: "Unauthorized! Invalid or expired token." });
  }
}