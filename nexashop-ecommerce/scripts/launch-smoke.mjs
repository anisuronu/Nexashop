import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm, rmdir } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { promisify } from "node:util";
import { mongo } from "mongoose";

const mongoUrl = new URL(process.env.MONGODB_URI);
assert(mongoUrl.protocol === "mongodb:" && mongoUrl.hostname === "127.0.0.1"
  && mongoUrl.searchParams.has("replicaSet") && !mongoUrl.username && !mongoUrl.password,
"Use an unauthenticated loopback test replica set.");

const suffix = randomBytes(8).toString("hex");
const sourceName = "nexashop_launch_" + suffix;
const restoredName = sourceName + "_restore";
const fixtureUrl = new URL(mongoUrl);
fixtureUrl.pathname = "/" + sourceName;
const client = new mongo.MongoClient(fixtureUrl.href, { serverSelectionTimeoutMS: 3000 });
const db = client.db(sourceName);
const restored = client.db(restoredName);
const publicOrigin = "https://nexashop.example";
const sku = "LAUNCH-LINEN-M";
const productPath = "/products/launch-linen";
const itemPrice = 75000;
const deliveryFee = 6000;
const reportPath = "/api/v1/admin/sales.csv";

function availablePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

const port = await availablePort();
const origin = "http://127.0.0.1:" + port;

function request(path, { cookie, method = "GET", body } = {}) {
  const headers = { Origin: origin, "User-Agent": "Googlebot" };
  if (cookie) headers.Cookie = cookie;
  if (typeof body === "string") headers["Content-Type"] = "application/json";
  return fetch(origin + path, { method, headers, body, redirect: "manual", signal: AbortSignal.timeout(15000) });
}

async function signup(name, admin = false) {
  const email = name.toLowerCase() + "@example.test";
  const password = randomBytes(24).toString("hex");
  const auth = (action, values) => request("/api/v1/auth/" + action + "/email", {
    method: "POST", body: JSON.stringify({ email, password, ...values }),
  });
  const created = await auth("sign-up", { name });
  assert.equal(created.status, 200, "Account registration");
  const { user } = await created.json();
  if (admin) {
    const result = await db.collection("user").updateOne({ email }, { $set: { role: "admin" } });
    assert.equal(result.modifiedCount, 1);
  }
  const signedIn = await auth("sign-in", {});
  assert.equal(signedIn.status, 200, "Account sign-in");
  const cookie = signedIn.headers.getSetCookie().find((value) => /session_token=/.test(value))?.split(";")[0];
  assert(cookie, "Session cookie");
  return { cookie, id: user.id };
}

async function action(path, label, cookie) {
  const response = await request(path, { cookie });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const form = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)]
    .map(([markup]) => markup).find((markup) => markup.includes(">" + label + "</button>"));
  assert(form, "Expected \"" + label + "\" form at " + path);
  const fields = [...form.matchAll(/<input\b[^>]*>/g)].map(([input]) => input)
    .filter((input) => input.includes('type="hidden"')).map((input) => [
      input.match(/\bname="([^"]+)"/)?.[1],
      (input.match(/\bvalue="([^"]*)"/)?.[1] ?? "").replace(/&quot;|&#x27;|&lt;|&gt;|&amp;/g,
        (entity) => ({ "&quot;": '"', "&#x27;": "'", "&lt;": "<", "&gt;": ">", "&amp;": "&" })[entity]),
    ]).filter(([name]) => name);
  assert(fields.some(([name]) => name.startsWith("$ACTION_")), "React form action fields");
  return (values = {}) => {
    const body = new FormData();
    for (const [name, value] of fields) body.append(name, value);
    for (const [name, value] of Object.entries(values)) body.set(name, value);
    return request(path, { method: "POST", cookie, body });
  };
}

async function seedCatalogue() {
  const { insertedId: categoryId } = await db.collection("categories").insertOne({ name: "Linen", slug: "linen" });
  const now = new Date();
  const product = {
    name: "Launch linen shirt",
    categoryId,
    audience: "Unisex",
    description: "A lightweight linen shirt.",
    price: itemPrice,
    salePrice: null,
    imageIds: [],
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
  const { insertedId } = await db.collection("products").insertOne({
    ...product, slug: "launch-linen", code: "LAUNCH-LINEN", status: "active",
    variants: [{ sku, size: "M", color: "Cream", stock: 1, archived: false }],
  });
  await db.collection("products").insertOne({
    ...product, slug: "launch-archived", code: "LAUNCH-ARCHIVED", status: "archived",
    variants: [{ sku: "LAUNCH-ARCHIVED-S", size: "S", color: "Cream", stock: 0, archived: false }],
  });
  const campaign = {
    name: "Launch collection", description: "Linen for warmer days.", kind: "featured", active: true,
    rank: 1, productIds: [insertedId], startsAt: null, endsAt: null, updatedAt: now,
  };
  await db.collection("campaigns").insertMany([
    { ...campaign, slug: "launch-collection" },
    { ...campaign, slug: "launch-future", startsAt: new Date(Date.now() + 86400000) },
  ]);
  return insertedId;
}

async function checkDiscovery() {
  const page = await request(productPath);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get("x-powered-by"), null);
  assert.equal(page.headers.get("x-content-type-options"), "nosniff");
  assert.equal(page.headers.get("x-frame-options"), "DENY");
  assert.match(page.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.match(await page.text(), /rel="canonical" href="https:\/\/nexashop\.example\/products\/launch-linen"/);
  const collection = await request("/collections/launch-collection");
  assert.equal(collection.status, 200);
  assert.match(await collection.text(), /rel="canonical" href="https:\/\/nexashop\.example\/collections\/launch-collection"/);
  assert.equal((await request("/products/launch-archived")).status, 404);
  assert.equal((await request("/collections/launch-future")).status, 404);
  assert.equal((await request("/api/v1/health/database")).status, 404);
  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Sitemap: https:\/\/nexashop\.example\/sitemap\.xml/);
  const sitemap = await request("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  const xml = await sitemap.text();
  assert(xml.includes(publicOrigin + productPath) && xml.includes(publicOrigin + "/collections/launch-collection"));
  assert.doesNotMatch(xml, /launch-archived|launch-future|\/admin|\/orders/);
  const privatePage = await request("/admin/orders");
  assert.equal(privatePage.status, 307);
  assert.equal(privatePage.headers.get("x-robots-tag"), "noindex");
  assert.equal((await request(reportPath)).status, 401);
  console.log("Passed public sitemap, canonicals, security headers, and guest access checks.");
}

async function checkOrder(productId) {
  const [buyer, other] = await Promise.all([signup("Buyer"), signup("Other")]);
  const admin = await signup("Administrator", true);
  assert.equal((await request(reportPath, other)).status, 403);
  const prepareCheckout = async ({ cookie }) => {
    const add = await action(productPath, "Add to cart", cookie);
    const response = await add({ sku, quantity: "1" });
    assert.equal(response.status, 200);
    await response.text();
    return action("/checkout", "Place COD order", cookie);
  };
  const checkouts = await Promise.all([buyer, other].map(prepareCheckout));
  const delivery = { name: "Launch customer", phone: "01700000000", address: "100 Launch test avenue", district: "Dhaka", zone: "dhaka" };
  const results = await Promise.all(checkouts.map((checkout) => checkout(delivery)));
  const winner = results.findIndex(({ status }) => status === 303);
  assert.equal(results.filter(({ status }) => status === 303).length, 1, "One of two checkout requests must succeed");
  assert.equal(results[1 - winner].status, 200, "Competing checkout should return a validation message");
  await Promise.all(results.map((response) => response.text()));
  const location = results[winner].headers.get("location");
  const repeat = await checkouts[winner](delivery);
  assert.equal(repeat.status, 303);
  assert.equal(repeat.headers.get("location"), location);
  await repeat.text();

  const order = await db.collection("orders").findOne();
  const orderPath = "/orders/" + order._id;
  assert.equal(new URL(location, origin).pathname, orderPath);
  assert.equal(await db.collection("orders").countDocuments(), 1);
  assert.equal(order.total, itemPrice + deliveryFee);
  assert.equal(order.payment.method, "cod");
  assert.equal(order.payment.status, "pending");
  const accounts = [buyer, other];
  assert.equal(order.accountId, accounts[winner].id);
  const ownerView = await request(orderPath, accounts[winner]);
  assert.equal(ownerView.status, 200);
  assert.match(ownerView.headers.get("cache-control") ?? "", /no-store/);
  const otherView = await request(orderPath, accounts[1 - winner]);
  assert.equal(otherView.status, 404);
  assert(!(await otherView.text()).includes(order.orderNumber), "Other customer's order data leaked");
  assert.equal((await request("/admin" + orderPath, accounts[winner])).status, 404);
  assert.equal((await db.collection("products").findOne({ _id: productId })).variants[0].stock, 0);
  assert.equal(await db.collection("inventorymovements").countDocuments({ productId, delta: -1 }), 1);
  console.log("Passed concurrent checkout, duplicate submission, stock reservation, and order ownership checks.");

  const adminPath = "/admin" + orderPath;
  for (const status of ["confirmed", "processing", "packed", "shipped", "delivered"]) {
    const advance = await action(adminPath, "Mark " + status, admin.cookie);
    if (status === "delivered") {
      const missingCash = await advance();
      assert.equal(missingCash.status, 200);
      await missingCash.text();
      assert.equal((await db.collection("orders").findOne({ _id: order._id })).status, "shipped");
    }
    const response = await advance(status === "delivered" ? { collectedCash: "on" } : {});
    assert.equal(response.status, 200);
    await response.text();
    assert.equal((await db.collection("orders").findOne({ _id: order._id })).status, status);
  }
  const paid = await db.collection("orders").findOne({ _id: order._id });
  assert.equal(paid.payment.status, "collected");
  assert.equal(paid.payment.collectedAmount, itemPrice + deliveryFee);
  const report = await request(reportPath, admin);
  assert.equal(report.status, 200);
  assert.match(await report.text(), /Launch linen shirt/);
  console.log("Passed COD collection confirmation, fulfilment, and admin CSV checks.");
  return paid;
}

async function verifyRestore(order) {
  const tools = process.env.NEXASHOP_MONGODB_TOOLS_DIR;
  if (!tools) return;
  const temp = await mkdtemp(join(tmpdir(), "nexashop-launch-archive-"));
  const archive = join(temp, "fixture.archive");
  const run = promisify(execFile);
  const extension = process.platform === "win32" ? ".exe" : "";
  const serverUrl = new URL(fixtureUrl);
  serverUrl.pathname = "/";
  try {
    await run(join(tools, "mongodump" + extension), ["--uri", fixtureUrl.href, "--archive=" + archive, "--gzip"]);
    await run(join(tools, "mongorestore" + extension), [
      "--uri", serverUrl.href, "--archive=" + archive, "--gzip", "--stopOnError",
      "--nsFrom", sourceName + ".*", "--nsTo", restoredName + ".*",
    ]);
    assert.deepEqual(await restored.collection("orders").findOne({ _id: order._id }), order);
    const indexes = await restored.collection("orders").indexes();
    assert(indexes.some(({ key, unique }) => key.accountId === 1 && key.requestKey === 1 && unique));
    console.log("Passed MongoDB archive restore and unique checkout index verification.");
  } finally {
    await rm(archive, { force: true });
    await rmdir(temp);
  }
}

let server;
let serverLog = "";
try {
  await client.connect();
  const productId = await seedCatalogue();
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      MONGODB_URI: fixtureUrl.href,
      BETTER_AUTH_URL: "",
      RENDER_EXTERNAL_URL: origin,
      BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
      NEXASHOP_SITE_URL: publicOrigin,
      NEXASHOP_DHAKA_DELIVERY_POISHA: String(deliveryFee),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const output of [server.stdout, server.stderr]) {
    output.on("data", (chunk) => { serverLog = (serverLog + chunk).slice(-4000); });
  }
  const deadline = Date.now() + 20000;
  let ready = false;
  while (!ready && Date.now() < deadline && server.exitCode === null) {
    ready = await request("/api/v1/health/ready").then(async (response) => {
      const result = await response.json();
      return response.ok && result.status === "ready" && response.headers.get("cache-control") === "no-store";
    }).catch(() => false);
    if (!ready) await setTimeout(250);
  }
  assert(ready, "Production server did not become ready.\n" + serverLog);
  await checkDiscovery();
  const order = await checkOrder(productId);
  await verifyRestore(order);
} finally {
  if (server?.exitCode === null) {
    await new Promise((resolve) => {
      server.once("exit", resolve);
      server.kill();
    });
  }
  try {
    await Promise.all([db.dropDatabase(), restored.dropDatabase()]);
  } finally {
    await client.close();
  }
}
