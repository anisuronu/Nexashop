import mongoose from "mongoose";
import { getAuth } from "../lib/server/auth.ts";
import { connectDatabase } from "../lib/server/database.ts";

async function createAdmin() {
  const email = process.env.NEXASHOP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.NEXASHOP_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set NEXASHOP_ADMIN_EMAIL and a password of at least 12 characters");
  }

  const auth = await getAuth();
  const connection = await connectDatabase();
  const users = connection.getClient().db(connection.name).collection("user");
  if (await users.findOne({ email }, { projection: { _id: 1 } })) {
    throw new Error("Choose an email address without an existing account");
  }

  const { user } = await auth.api.signUpEmail({
    body: { email, password, name: "Nexashop Admin" },
  });
  const result = await users.updateOne(
    { _id: new mongoose.Types.ObjectId(user.id), email, role: "customer" },
    { $set: { role: "admin", updatedAt: new Date() } },
  );
  if (result.modifiedCount !== 1) {
    throw new Error("Administrator role could not be assigned");
  }
}

try {
  await createAdmin();
  console.log("Administrator created.");
} catch (error) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  console.error("Could not create administrator.", message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
