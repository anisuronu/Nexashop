import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { authBasePath } from "../auth-config.ts";
import { connectDatabase } from "./database.ts";
import { configuredAuthUrl } from "./site-url.ts";

async function createAuth() {
  const baseURL = configuredAuthUrl();
  const secret = process.env.BETTER_AUTH_SECRET;
  const development = process.env.NODE_ENV === "development";

  if (!baseURL || !secret || secret.length < 32) {
    throw new Error("Configure BETTER_AUTH_URL and a strong BETTER_AUTH_SECRET");
  }

  const connection = await connectDatabase();
  const client = connection.getClient();

  return betterAuth({
    appName: "Nexashop",
    baseURL,
    basePath: authBasePath,
    secret,
    trustedOrigins: development ? ["http://localhost:3000", "http://127.0.0.1:3000"] : [],
    database: mongodbAdapter(client.db(connection.name), { client }),
    emailAndPassword: { enabled: true, autoSignIn: false, minPasswordLength: 12 },
    user: {
      additionalFields: {
        role: { type: ["customer", "admin"], defaultValue: "customer", input: false },
      },
    },
    session: {
      expiresIn: 7 * 24 * 60 * 60,
      cookieCache: { enabled: false },
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: process.env.TRUSTED_CLIENT_IP_HEADER
          ? [process.env.TRUSTED_CLIENT_IP_HEADER]
          : [],
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth().catch((error: unknown) => {
    auth = undefined;
    throw error;
  });
  return auth;
}
