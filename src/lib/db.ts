import "server-only";
import { Collection, Db, MongoClient, ObjectId } from "mongodb";
import type { CouponRule } from "./couponRules";
import type { OrderPaymentMethod, OrderStatus } from "./orderTypes";

export interface UserDocument {
  name: string;
  email: string;
  /** Absent for accounts created with Google sign-in. */
  passwordHash?: string;
  /** Google account id ("sub"), set when the user signs in with Google. */
  googleId?: string;
  /** Coupons this user has collected ("เก็บโค้ด"). */
  claimedCouponIds?: ObjectId[];
  roles: Array<"customer" | "sales" | "warehouse" | "admin">;
  isActive: boolean;
  createdAt: Date;
  corporateRegistration?: boolean;
  phone?: string;
  /** Delivery addresses, embedded in the user document (at most 5). */
  addresses?: AddressDocument[];
  preferences?: { installWindow: "morning" | "afternoon" | "evening"; notifyLine: boolean; notifySms: boolean };
  updatedAt?: Date;
}

/** One saved delivery address (embedded in `users.addresses`). */
export interface AddressDocument {
  id: string;
  label: "home" | "condo" | "office";
  fullName: string;
  phone: string;
  addressLine: string;
  district: string;
  province: string;
  postalCode: string;
  floor: string;
  hasElevator: boolean;
  note: string;
  isDefault: boolean;
}

export interface OrderItemDocument {
  productId: string;
  modelCode: string;
  name: string;
  image: string;
  unitPrice: number;
  originalUnitPrice: number;
  quantity: number;
  addOnInstallation: boolean;
  addOnHaulAway: boolean;
  lineTotal: number;
  /** Category slug at the time of the order (for coupons). */
  category?: string;
  /** Set when this line was bought at a Flash Sale price. */
  flashRoundId?: string;
}

export interface OrderDocument {
  orderNumber: string;
  userId: ObjectId;
  customerEmail: string;
  customerName: string;
  items: OrderItemDocument[];
  /** All amounts in baht (snapshot at order time). */
  pricing: {
    subtotal: number;
    installCount: number;
    addOns: number;
    shippingFee: number;
    totalSavings: number;
    /** Coupon discount (already subtracted from total). */
    discount?: number;
    couponCode?: string;
    total: number;
  };
  shipping: {
    fullName: string;
    phone: string;
    addressLine: string;
    district: string;
    province: string;
    postalCode: string;
    note?: string;
  };
  paymentMethod: OrderPaymentMethod;
  status: OrderStatus;
  salesNote?: string;
  verifiedBy?: string;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
  statusHistory: Array<{ status: OrderStatus; at: Date; by: string; note?: string }>;
}

export interface ReviewDocument {
  productId: string;
  userId: ObjectId;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export type CouponDocument = CouponRule & { startsAt: Date; expiresAt: Date; createdAt: Date };

export interface CouponRedemptionDocument {
  couponId: ObjectId;
  userId: ObjectId;
  orderId: ObjectId;
  orderNumber: string;
  discountAmount: number;
  createdAt: Date;
}

/** `categories` collection. Products reference a category by its _id (categoryId). */
export interface CategoryDocument {
  slug: string; // e.g. "Kitchen Tech" (also used in URLs/filters)
  name: string; // Thai display name
  icon: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
}

/** `products` collection — the shop's catalog. All prices are whole baht. */
export interface ProductDocument {
  sku: string; // public id, e.g. "vc-ac-01"
  name: string;
  modelCode: string;
  categoryId: ObjectId; // reference -> categories._id
  price: number;
  originalPrice: number;
  stock: number;
  status: "active" | "hidden";
  images: string[];
  description: string;
  ratingAvg: number;
  ratingCount: number;
  badges: { tech: string; service: string };
  specs: {
    wattage: number;
    inverter: boolean;
    energyStar: boolean;
    smartWifi: boolean;
    ultraQuiet: boolean;
    noiseLevelDb: number;
    cordLengthM: number;
    circuitBreaker: string;
    dimensions: string;
    warrantyYears: number;
    primarySpec: string;
    secondarySpec: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

/** `productImages` collection: photos uploaded by an admin (stored in MongoDB, served by /api/product-images/{id}). */
export interface ProductImageDocument {
  contentType: string;
  data: import("mongodb").Binary;
  size: number;
  uploadedBy: ObjectId;
  createdAt: Date;
}

export interface ShipmentEventDocument {
  code: import("./orderTypes").ShipmentStep;
  title: string;
  detail?: string;
  location: string;
  at: Date;
}

/** Follows the blueprint's Shipment collection (orderId, carrier, trackingNo, status, packedBy, shippedAt). */
export interface ShipmentDocument {
  orderId: ObjectId;
  orderNumber: string;
  carrier: string;
  trackingNo: string;
  status: import("./orderTypes").ShipmentStep;
  /** Scheduled timeline; events with `at` in the future have not happened yet. */
  events: ShipmentEventDocument[];
  route: string[];
  heldAt?: Date;
  packedBy?: string;
  shippedAt?: Date;
  createdAt: Date;
}

export interface CounterDocument {
  key: string;
  seq: number;
}

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
  usersCollectionPromise?: Promise<Collection<UserDocument>>;
  ordersCollectionPromise?: Promise<Collection<OrderDocument>>;
  reviewsCollectionPromise?: Promise<Collection<ReviewDocument>>;
  couponsCollectionPromise?: Promise<Collection<CouponDocument>>;
  redemptionsCollectionPromise?: Promise<Collection<CouponRedemptionDocument>>;
  countersCollectionPromise?: Promise<Collection<CounterDocument>>;
  shipmentsCollectionPromise?: Promise<Collection<ShipmentDocument>>;
  productsCollectionPromise?: Promise<Collection<ProductDocument>>;
  categoriesCollectionPromise?: Promise<Collection<CategoryDocument>>;
  productImagesCollectionPromise?: Promise<Collection<ProductImageDocument>>;
};

/**
 * Caches a promise on globalThis, but forgets it if it rejects, so that a
 * failed first connection (for example a wrong MONGODB_URI that was fixed
 * later) is retried on the next request instead of failing until restart.
 */
function cachePromise<
  K extends
    | "mongoClientPromise"
    | "usersCollectionPromise"
    | "ordersCollectionPromise"
    | "reviewsCollectionPromise"
    | "couponsCollectionPromise"
    | "redemptionsCollectionPromise"
    | "countersCollectionPromise"
    | "shipmentsCollectionPromise"
    | "productsCollectionPromise"
    | "categoriesCollectionPromise"
    | "productImagesCollectionPromise",
>(
  key: K,
  create: () => NonNullable<(typeof globalForMongo)[K]>
): NonNullable<(typeof globalForMongo)[K]> {
  const existing = globalForMongo[key];
  if (existing) return existing as NonNullable<(typeof globalForMongo)[K]>;
  const promise = create();
  globalForMongo[key] = promise;
  promise.catch(() => {
    if (globalForMongo[key] === promise) globalForMongo[key] = undefined;
  });
  return promise;
}

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");

  const client = await cachePromise("mongoClientPromise", () =>
    new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 }).connect()
  );
  return client.db();
}

export async function getUsersCollection(): Promise<Collection<UserDocument>> {
  return cachePromise("usersCollectionPromise", async () => {
    const db = await getDb();
    const users = db.collection<UserDocument>("users");
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      users.createIndex(
        { googleId: 1 },
        { unique: true, partialFilterExpression: { googleId: { $type: "string" } } }
      ),
    ]);
    return users;
  });
}

export async function getOrdersCollection(): Promise<Collection<OrderDocument>> {
  return cachePromise("ordersCollectionPromise", async () => {
    const db = await getDb();
    const orders = db.collection<OrderDocument>("orders");
    await Promise.all([
      orders.createIndex({ orderNumber: 1 }, { unique: true }),
      orders.createIndex({ userId: 1, createdAt: -1 }),
      orders.createIndex({ status: 1, createdAt: -1 }),
      orders.createIndex(
        { userId: 1, idempotencyKey: 1 },
        { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
      ),
    ]);
    return orders;
  });
}

export async function getReviewsCollection(): Promise<Collection<ReviewDocument>> {
  return cachePromise("reviewsCollectionPromise", async () => {
    const db = await getDb();
    const reviews = db.collection<ReviewDocument>("reviews");
    await Promise.all([
      // One review per customer per product (posting again updates it).
      reviews.createIndex({ productId: 1, userId: 1 }, { unique: true }),
      reviews.createIndex({ productId: 1, createdAt: -1 }),
    ]);
    return reviews;
  });
}

/** Demo vouchers. Inserted once (by code); later edits in the database are kept. */
const SEED_COUPONS: Array<Omit<CouponDocument, "usedCount" | "claimedCount" | "createdAt">> = [
  {
    code: "WELCOME100",
    title: "ส่วนลดสมาชิกใหม่",
    type: "fixed",
    value: 100,
    maxDiscount: null,
    minSpend: 1000,
    applicableProductIds: [],
    applicableCategoryIds: [],
    usageLimit: null,
    perUserLimit: 1,
    requiresClaim: false,
    claimLimit: null,
    startsAt: new Date("2026-11-01T00:00:00+07:00"),
    expiresAt: new Date("2026-12-31T23:59:59+07:00"),
    isActive: true,
  },
  {
    code: "KITCHEN10",
    title: "เครื่องใช้ในครัวลด 10%",
    type: "percent",
    value: 10,
    maxDiscount: 500,
    minSpend: 2000,
    applicableProductIds: [],
    applicableCategoryIds: ["Kitchen Tech"],
    usageLimit: 500,
    perUserLimit: 2,
    requiresClaim: false,
    claimLimit: null,
    startsAt: new Date("2026-11-01T00:00:00+07:00"),
    expiresAt: new Date("2026-12-31T23:59:59+07:00"),
    isActive: true,
  },
  {
    code: "MEGA500",
    title: "กิจกรรมแจกโค้ด ลด ฿500 (50 สิทธิ์)",
    type: "fixed",
    value: 500,
    maxDiscount: null,
    minSpend: 10000,
    applicableProductIds: [],
    applicableCategoryIds: [],
    usageLimit: 50,
    perUserLimit: 1,
    requiresClaim: true,
    claimLimit: 50,
    startsAt: new Date("2026-11-01T00:00:00+07:00"),
    expiresAt: new Date("2026-12-31T23:59:59+07:00"),
    isActive: true,
  },
  {
    code: "COOL1000",
    title: "แอร์ลด ฿1,000 (100 สิทธิ์)",
    type: "fixed",
    value: 1000,
    maxDiscount: null,
    minSpend: 15000,
    applicableProductIds: ["vc-ac-01", "vc-ac-09"],
    applicableCategoryIds: [],
    usageLimit: 100,
    perUserLimit: 1,
    requiresClaim: true,
    claimLimit: 100,
    startsAt: new Date("2026-11-01T00:00:00+07:00"),
    expiresAt: new Date("2026-12-31T23:59:59+07:00"),
    isActive: true,
  },
];

export async function getCouponsCollection(): Promise<Collection<CouponDocument>> {
  return cachePromise("couponsCollectionPromise", async () => {
    const db = await getDb();
    const coupons = db.collection<CouponDocument>("coupons");
    await coupons.createIndex({ code: 1 }, { unique: true });
    await seedCoupons(coupons);
    return coupons;
  });
}

/** Inserts the demo vouchers that are missing (by code). Existing ones are left unchanged. */
export async function seedCoupons(coupons: Collection<CouponDocument>) {
  for (const seed of SEED_COUPONS) {
    await coupons.updateOne(
      { code: seed.code },
      { $setOnInsert: { ...seed, usedCount: 0, claimedCount: 0, createdAt: new Date() } },
      { upsert: true }
    );
  }
}

export async function getCouponRedemptionsCollection(): Promise<Collection<CouponRedemptionDocument>> {
  return cachePromise("redemptionsCollectionPromise", async () => {
    const db = await getDb();
    const redemptions = db.collection<CouponRedemptionDocument>("couponRedemptions");
    await Promise.all([
      redemptions.createIndex({ couponId: 1, userId: 1 }),
      redemptions.createIndex({ orderId: 1 }, { unique: true }),
    ]);
    return redemptions;
  });
}

export async function getCountersCollection(): Promise<Collection<CounterDocument>> {
  return cachePromise("countersCollectionPromise", async () => {
    const db = await getDb();
    const counters = db.collection<CounterDocument>("counters");
    await counters.createIndex({ key: 1 }, { unique: true });
    return counters;
  });
}

export async function getShipmentsCollection(): Promise<Collection<ShipmentDocument>> {
  return cachePromise("shipmentsCollectionPromise", async () => {
    const db = await getDb();
    const shipments = db.collection<ShipmentDocument>("shipments");
    await Promise.all([
      shipments.createIndex({ orderId: 1 }, { unique: true }),
      shipments.createIndex({ trackingNo: 1 }, { unique: true }),
    ]);
    return shipments;
  });
}

export async function getProductsCollection(): Promise<Collection<ProductDocument>> {
  return cachePromise("productsCollectionPromise", async () => {
    const db = await getDb();
    const products = db.collection<ProductDocument>("products");
    await Promise.all([
      products.createIndex({ sku: 1 }, { unique: true }),
      products.createIndex({ categoryId: 1, status: 1 }),
    ]);
    return products;
  });
}

export async function getCategoriesCollection(): Promise<Collection<CategoryDocument>> {
  return cachePromise("categoriesCollectionPromise", async () => {
    const db = await getDb();
    const categories = db.collection<CategoryDocument>("categories");
    await categories.createIndex({ slug: 1 }, { unique: true });
    return categories;
  });
}

export async function getProductImagesCollection(): Promise<Collection<ProductImageDocument>> {
  return cachePromise("productImagesCollectionPromise", async () => {
    const db = await getDb();
    return db.collection<ProductImageDocument>("productImages");
  });
}
