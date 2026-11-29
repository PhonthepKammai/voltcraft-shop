// Imports the starter categories and products into MongoDB.
//
//   npm run seed            add missing categories/products (existing ones are left as they are)
//   npm run seed -- --reset delete ALL products, then import the starter list again
//
// The website never reads these JSON files: it only reads the `products`
// and `categories` collections. This script is just the one-time import.
import { readFileSync } from "node:fs";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set. Run with: npm run seed (reads .env.local)");
  process.exit(1);
}

const reset = process.argv.includes("--reset");
const categories = JSON.parse(readFileSync(new URL("./seed-data/categories.json", import.meta.url), "utf8"));
const products = JSON.parse(readFileSync(new URL("./seed-data/products.json", import.meta.url), "utf8"));

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
try {
  await client.connect();
  const db = client.db();
  console.log(`Connected to database "${db.databaseName}"`);

  const categoryCol = db.collection("categories");
  const productCol = db.collection("products");
  await categoryCol.createIndex({ slug: 1 }, { unique: true });
  await productCol.createIndex({ sku: 1 }, { unique: true });
  await productCol.createIndex({ categoryId: 1, status: 1 });

  // 1) Categories: upsert by slug, then remember their _id for the product reference.
  const now = new Date();
  for (const c of categories) {
    await categoryCol.updateOne(
      { slug: c.slug },
      { $set: { name: c.name, icon: c.icon, sortOrder: c.sortOrder, isActive: true }, $setOnInsert: { createdAt: now } },
      { upsert: true }
    );
  }
  const categoryIds = new Map((await categoryCol.find().toArray()).map((c) => [c.slug, c._id]));

  // 2) Products
  if (reset) {
    const { deletedCount } = await productCol.deleteMany({});
    console.log(`--reset: deleted ${deletedCount} products`);
  }
  let added = 0;
  for (const p of products) {
    const { category, image, ...rest } = p;
    const categoryId = categoryIds.get(category);
    if (!categoryId) throw new Error(`Unknown category "${category}" for ${p.sku}`);
    const result = await productCol.updateOne(
      { sku: p.sku },
      {
        $setOnInsert: {
          ...rest,
          categoryId,
          images: image ? [image] : [],
          ratingCount: 0,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true }
    );
    if (result.upsertedCount) added++;
  }
  const total = await productCol.countDocuments();
  console.log(`Categories: ${categories.length}. Products added: ${added}. Products in database: ${total}.`);
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
