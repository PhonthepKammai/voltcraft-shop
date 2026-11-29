This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## ติดตั้งบนเครื่องใหม่ (ภาษาไทย)

### 1. สิ่งที่ต้องคัดลอกไป
คัดลอกทั้งโฟลเดอร์โปรเจกต์ **ยกเว้น** `node_modules\` และ `.next\` (สร้างใหม่ได้เองและใหญ่มาก)

- `src\`, `public\` (รวมรูปสินค้าใน `public\products\`)
- `package.json`, `package-lock.json`
- `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `next-env.d.ts`, `.gitignore`, `.env.example`, `README.md`
- **`.env.local`** (สำคัญที่สุด มีค่า `MONGODB_URI`, `JWT_SECRET` และค่า Google ถ้าใช้)

> `.env.local` มีรหัสลับ อย่าส่งในที่สาธารณะหรืออัปโหลดขึ้น GitHub (`.gitignore` กันไว้แล้ว ถ้าใช้ Git ต้องคัดลอกไฟล์นี้ไปเองแยกต่างหาก)
> ถ้าไม่มีไฟล์นี้ ให้คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่าเอง (ดูหัวข้อ Authentication setup ด้านล่าง)

### 2. ติดตั้งโปรแกรม
- **Node.js 20.9 ขึ้นไป** (แนะนำรุ่น LTS จาก https://nodejs.org) ตรวจด้วย `node -v`

### 3. ติดตั้งและรัน
เปิด Terminal / PowerShell ในโฟลเดอร์โปรเจกต์ แล้วรัน
```bash
npm ci          # ติดตั้ง package ตามเวอร์ชันใน package-lock.json
npm run seed    # (ครั้งแรกครั้งเดียว) ใส่หมวดหมู่ + สินค้าตัวอย่าง 32 รายการลง MongoDB
npm run dev     # เปิดเซิร์ฟเวอร์สำหรับพัฒนา
```
แล้วเปิด http://localhost:3000

ถ้าต้องการรันแบบใช้งานจริง:
```bash
npm run build
npm start
```

### 4. ตั้งค่านอกโปรเจกต์
- **MongoDB Atlas → Network Access**: เพิ่ม IP ของเครื่องใหม่ (กด "Add Current IP Address" จากเครื่องนั้น) ไม่เช่นนั้นจะเชื่อมฐานข้อมูลไม่ได้ ถ้าตั้ง `0.0.0.0/0` ไว้แล้วข้ามได้
- **Google Login (ถ้าใช้)**: ถ้ายังรันที่ `http://localhost:3000` ใช้ได้เลย ถ้าเปลี่ยนพอร์ตหรือโดเมน ต้องเพิ่ม redirect URI `<ที่อยู่เว็บ>/api/auth/google/callback` ใน Google Cloud และตั้ง `APP_URL` ใน `.env.local`

### 5. ตรวจว่าใช้งานได้
1. เปิด http://localhost:3000/portal/auth แล้วสมัครหรือล็อกอิน (บัญชีเดิมยังอยู่ เพราะข้อมูลเก็บใน MongoDB Atlas)
2. เพิ่มสินค้าลงรถเข็น → สั่งสินค้า → กด "ติดตามพัสดุ"
3. ดูข้อมูลใน Atlas → Browse Collections (ถ้า `MONGODB_URI` ไม่ได้ระบุชื่อ database ข้อมูลจะอยู่ใน database ชื่อ `test`)

## สินค้าใน MongoDB และหน้าแอดมิน

- หน้าร้านอ่านสินค้าจาก collection `products` (อ้างอิงหมวดหมู่ใน `categories` ด้วย `categoryId`) ทุกครั้งที่เปิดหน้า **ไม่มีรายการสินค้าเขียนตายตัวในโค้ดเว็บ**
- `npm run seed` นำเข้าสินค้าเริ่มต้นจาก `scripts/seed-data/*.json` ครั้งเดียว (รันซ้ำได้ จะเพิ่มเฉพาะ SKU ที่ยังไม่มี ไม่ทับที่แอดมินแก้ไว้) ถ้าต้องการล้างแล้วนำเข้าใหม่ทั้งหมด: `npm run seed -- --reset`
- หน้าแอดมิน: **http://localhost:3000/portal/admin** (บัญชีที่ `roles` มี `"admin"`) เพิ่ม / แก้ไข / ซ่อน / ลบสินค้า แก้ราคาและสต็อกในตารางได้ทันที อัปโหลดรูป (PNG/JPG/WEBP ≤ 1 MB) ซึ่งเก็บใน collection `productImages`
- การตรวจสิทธิ์ทำที่เซิร์ฟเวอร์ทุกครั้ง (`src/lib/adminProducts.ts` → `requireAdmin`) ลูกค้าหรือฝ่ายขายเรียก `/api/admin/*` จะได้ 403
- ตอนสั่งซื้อ ระบบตัดสต็อกใน `products.stock` แบบ atomic (`$inc` พร้อมเงื่อนไข `stock >= จำนวน`) ถ้าของไม่พอจะแจ้งเตือนและไม่สร้างออเดอร์
- ออเดอร์เก็บสำเนาชื่อ/ราคา/รูปสินค้าไว้ในตัวเอง (embed) จึงลบสินค้าได้โดยออเดอร์เก่าไม่เสีย

| Collection | เก็บอะไร | ความสัมพันธ์ |
|---|---|---|
| `products` | สินค้า (sku, name, price, stock, status, images, specs) | อ้างอิง `categories._id` (reference) |
| `categories` | หมวดหมู่ | — |
| `productImages` | ไฟล์รูปที่แอดมินอัปโหลด (Binary) | `products.images` ชี้มาที่ `/api/product-images/<id>` |
| `orders` | คำสั่งซื้อ | `userId` อ้างอิง `users`; รายการสินค้า + ที่อยู่ embed ไว้ในเอกสาร |
| `users`, `reviews`, `coupons`, `couponRedemptions`, `counters`, `shipments` | สมาชิก รีวิว โค้ดส่วนลด การใช้โค้ด ตัวนับ Flash Sale การจัดส่ง | — |

## หน้าบัญชีของฉัน (`/portal/setting`)

ทุกแท็บอ่าน/เขียนข้อมูลจริงใน MongoDB ของผู้ใช้ที่ล็อกอินอยู่เท่านั้น
- **ประวัติ**: ชื่อ เบอร์โทร ช่วงเวลาติดตั้งที่สะดวก การแจ้งเตือน → `PATCH /api/account` (collection `users`)
- **ที่อยู่**: เพิ่ม/แก้/ลบ/ตั้งค่าเริ่มต้น สูงสุด 5 ที่อยู่ เก็บแบบ **embed** ใน `users.addresses` → `/api/account/addresses` ตอนสั่งซื้อจะกรอกที่อยู่เริ่มต้นให้อัตโนมัติ
- **เปลี่ยนรหัสผ่าน**: ตรวจรหัสเดิมด้วย bcrypt ก่อนเปลี่ยน → `POST /api/account/password` (บัญชีที่สมัครด้วย Google ตั้งรหัสผ่านได้)
- **การรับประกันสินค้า**: คำนวณจากคำสั่งซื้อ (`orders`) + การจัดส่ง (`shipments`) + ระยะประกันใน `products.specs.warrantyYears` เริ่มนับเมื่อจัดส่งสำเร็จ → `GET /api/account/warranties`

## นำขึ้นเว็บจริง (URL ที่เปิดได้) ด้วย Vercel

1. สร้าง repository บน GitHub แล้วอัปโหลดโปรเจกต์ (รวม `public/products/`) — **ห้ามอัปโหลด `.env.local`** (`.gitignore` กันไว้แล้ว)
   ```bash
   git init
   git add .
   git commit -m "VoltCraft shop"
   git branch -M main
   git remote add origin https://github.com/<ชื่อคุณ>/<ชื่อ repo>.git
   git push -u origin main
   ```
2. เข้า https://vercel.com → Sign in with GitHub → **Add New… → Project** → เลือก repo → Framework = Next.js
3. ก่อนกด Deploy เปิด **Environment Variables** ใส่ค่าเดียวกับใน `.env.local`
   - `MONGODB_URI`, `JWT_SECRET` (จำเป็น)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL=https://<ชื่อโปรเจกต์>.vercel.app` (ถ้าใช้ Google Login)
4. MongoDB Atlas → **Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`)** เพราะ Vercel ไม่มี IP คงที่
5. กด Deploy รอ 1–3 นาที จะได้ URL เช่น `https://voltcraft-shop.vercel.app` (ฐานข้อมูลเป็นตัวเดียวกับในเครื่อง จึงไม่ต้อง seed ซ้ำ)
6. ถ้าใช้ Google Login: เพิ่ม `https://<โดเมน>/api/auth/google/callback` ใน Google Cloud → Authorized redirect URIs
7. แก้โค้ดแล้ว `git push` อีกครั้ง Vercel จะ deploy ให้อัตโนมัติ

ตัวเลือกอื่น: Render.com (Web Service, build `npm run build`, start `npm start`) หรือ Netlify ใช้ env และ Network Access แบบเดียวกัน

## ไฟล์เก่าที่ลบทิ้งได้ (ไม่ได้ใช้แล้ว)

ไฟล์เหล่านี้เป็นต้นแบบหน้าจอเก่าที่มีข้อมูลสินค้าเขียนตายตัว ไม่มีหน้าไหนเรียกใช้แล้ว ลบได้เพื่อไม่ให้สับสนเวลาส่งงาน:
`src/app/_legacy/`, `src/app/portal/*/page-test.tsx`, `src/app/portal/sales/sales-test.tsx`, `src/app/portal/admin/mockData.ts`, `src/app/portal/admin/hooks/`, `src/app/portal/admin/components/`, `src/app/portal/admin/{constants,theme,types,utils}.ts`, `src/app/portal/sales/mockData.ts`, `src/app/portal/sales/hooks/useCatalog.ts`, `src/app/portal/sales/components/{CatalogTab,CatalogToolbar,ApplianceCard,ApplianceFormSheet,PromoModal,DeleteConfirmModal}.tsx`, `src/app/portal/storefront/mockData.ts`, `src/app/portal/setting/mockData.ts`, `src/app/portal/setting/hooks/{useAddresses,useProfile,useSecurityForm,useWarranties}.ts`, `src/app/portal/setting/components/{AddressCard,AddressModal,AddressesTab,BindSerialModal,IdentityCard,PersonalInfoTab,SecurityTab,ServiceRequestModal,WarrantiesTab,WarrantyCard,ProfileHero,PortalJumpBanner,PortalSwitcherModal,StaffGatewayBanner,AppHeader,TabNav}.tsx`
(ตรวจหลังลบด้วย `npm run build`)

### ปัญหาที่พบบ่อย
| อาการ | วิธีแก้ |
|---|---|
| `npm` หรือ `node` ไม่รู้จักคำสั่ง | ติดตั้ง Node.js แล้วเปิด Terminal ใหม่ |
| ล็อกอิน/สมัครแล้วขึ้น "ระบบขัดข้อง..." | ตรวจ `MONGODB_URI` ใน `.env.local`, Network Access ใน Atlas และ `JWT_SECRET` (ต้องยาวอย่างน้อย 32 ตัวอักษร) แล้วรีสตาร์ต `npm run dev` |
| ไม่มีปุ่ม Google | ยังไม่ได้ใส่ `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (ไม่บังคับ) |
| หน้าเว็บยังเป็นแบบเก่า | หยุดเซิร์ฟเวอร์ ลบโฟลเดอร์ `.next` แล้ว `npm run dev` ใหม่ และกด Ctrl+F5 |
| หน้าร้านขึ้น "ยังไม่มีสินค้าในฐานข้อมูล" | รัน `npm run seed` |
| เข้า `/portal/admin` แล้วขึ้น 403 | ตั้ง `roles` ของบัญชีใน Atlas (`users`) เป็น `["admin", "customer"]` แล้วออกจากระบบและเข้าใหม่ |
| พอร์ต 3000 ถูกใช้อยู่ | `npm run dev -- -p 3001` (ถ้าใช้ Google Login ต้องเพิ่ม redirect URI ของพอร์ตใหม่) |

> สถานะล็อกอินและรถเข็นเก็บอยู่ในเบราว์เซอร์ จึงไม่ย้ายตามมา ที่เครื่องใหม่ต้องล็อกอินใหม่

## Authentication setup

Register and login use MongoDB, bcryptjs password hashes, and a JWT stored in an HttpOnly cookie.

1. Create a MongoDB database (for example, a free MongoDB Atlas cluster) and copy its connection string.
2. Copy `.env.example` to `.env.local`.
3. Set `MONGODB_URI` to the connection string. Set `JWT_SECRET` to a random secret of at least 32 characters; generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Run `npm install` and `npm run dev`.
5. Open `/portal/auth`, register an account, then sign in.

The first register creates a `customer` account. Staff roles are never accepted from the public registration form; the project administrator must assign them separately in the database. The app uses `sales` as its sales role name.

Available endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`. Server code can call `getCurrentUser()` from `src/lib/auth.ts` to obtain the authenticated user and current roles.

## Sign in with Google (optional)

1. In Google Cloud Console, create a project, configure the OAuth consent screen (External; while in testing, add your Google accounts as test users), then create an OAuth client ID of type **Web application**.
2. Add the authorized redirect URI `http://localhost:3000/api/auth/google/callback` (add your real domain's `/api/auth/google/callback` too when you deploy).
3. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env.local` and restart `npm run dev`. The Google button appears on the sign-in and sign-up pages only when both are set.

New Google users get the `customer` role. If a Google email matches an existing account, Google is linked to that account. Accounts created with Google have no password, so they sign in with Google only.

## Shop and orders

- `/` and `/portal/storefront` show the same storefront. The cart is saved in the browser (localStorage), so it survives the sign-in redirect.
- Checkout requires sign-in. The customer enters delivery details and picks Cash on Delivery or Bank Transfer (pay later). No online payment is charged.
- `POST /api/orders` takes only product ids, quantities and add-on choices. The server prices the order from the `products` collection (whole baht) with `src/app/portal/storefront/pricing.ts`, takes the units out of `products.stock`, then saves it in the `orders` collection with an order number such as `VC-20261123-1A2B3C`.
- `GET /api/orders` returns the signed-in user's own orders. `GET /api/orders?scope=all` is for `sales`, `warehouse` and `admin` only. `GET /api/orders/{orderNumber}` returns 404 for other users' orders.
- `PATCH /api/orders/{orderNumber}` with `{"action":"approve"}` or `{"action":"flag","note":"..."}` is for `sales` and `admin` only.
- Customers see their orders at `/portal/setting?tab=orders`. Staff verify orders in the Orders tab of `/portal/sales`.

### Theme, sample products and reviews

- Shop colours live in `src/app/globals.css` (`--color-brand`, `--color-brand-dark`, `--color-brand-soft`, `--color-ink`). Change them to re-theme the customer pages.
- Products are in the `products` collection (seed with `npm run seed`, manage at `/portal/admin`). A product without an image shows a category illustration.
- Reviews: each product shows demo reviews from the review bot (`storefront/reviews.ts`, always labelled as bot samples) plus real reviews from the `reviews` collection. `POST /api/reviews` accepts `{ productId, rating, comment }` from signed-in customers who have ordered that product; posting again edits their review. `GET /api/reviews?productId=...` lists real reviews; `GET /api/reviews` returns per-product counts.

### Simulated delivery tracking

Every new order gets a shipment in the `shipments` collection with a simulated carrier (VoltCraft Express) and a tracking number. The delivery timeline is: order placed → confirmed → packing → handed to carrier → sorting centre → destination hub → out for delivery → delivered. One step happens every `SIMULATION_STEP_SECONDS` (default 60). Customers see it under "การซื้อของฉัน" → "ติดตามพัสดุ", with a route map and a "จำลองขั้นถัดไป" button to skip ahead for demos (`POST /api/orders/{orderNumber}/tracking`). In simulation mode an order awaiting verification is approved automatically when it reaches "confirmed". If sales flags a payment issue, the shipment pauses until the order is approved again. Set `SIMULATE_SHIPPING=false` to turn the simulation off.

To give an account the sales role, update it in MongoDB Atlas (Data Explorer, `users` collection): set `roles` to `["sales", "customer"]`, then sign out and in again.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
