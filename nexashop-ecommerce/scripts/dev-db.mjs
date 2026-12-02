import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";

const dbPath = fileURLToPath(new URL("../.local-mongo/", import.meta.url));
await mkdir(dbPath, { recursive: true });

const replicaSet = await MongoMemoryReplSet.create({
  instanceOpts: [{ port: 27028, dbPath }],
  replSet: { name: "nexashop-dev", ip: "127.0.0.1", spawn: { windowsHide: true } },
});

console.log("Development MongoDB is ready at", replicaSet.getUri("nexashop_dev"));

await new Promise((resolve) => {
  process.once("SIGINT", resolve);
  process.once("SIGTERM", resolve);
});
await replicaSet.stop({ doCleanup: false, force: false });
