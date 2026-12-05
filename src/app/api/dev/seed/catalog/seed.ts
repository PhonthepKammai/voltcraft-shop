// seed/catalogSeed.ts
import { Types } from "mongoose";

// 1. กำหนด ObjectId ล่วงหน้าเพื่อให้ Product อ้างอิงได้ตรงกัน
const catIds = {
  aircon: new Types.ObjectId("6751a0000000000000000101"),
  refrigerator: new Types.ObjectId("6751a0000000000000000102"),
  washer: new Types.ObjectId("6751a0000000000000000103"),
  tv: new Types.ObjectId("6751a0000000000000000104"),
  smallAppliance: new Types.ObjectId("6751a0000000000000000105"),
};

const brandIds = {
  samsung: new Types.ObjectId("6751b0000000000000000201"),
  lg: new Types.ObjectId("6751b0000000000000000202"),
  mitsubishi: new Types.ObjectId("6751b0000000000000000203"),
  sony: new Types.ObjectId("6751b0000000000000000204"),
  dyson: new Types.ObjectId("6751b0000000000000000205"),
};

// 2. ข้อมูลหมวดหมู่ (Category)
export const mockCategories = [
  {
    _id: catIds.aircon,
    name: "เครื่องปรับอากาศ",
    slug: "air-conditioners",
    icon: "https://images.unsplash.com/photo-1631545806609-35d4ae440431?auto=format&fit=crop&w=200&q=80",
    sortOrder: 1,
    isActive: true,
  },
  {
    _id: catIds.refrigerator,
    name: "ตู้เย็นและตู้แช่",
    slug: "refrigerators",
    icon: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=200&q=80",
    sortOrder: 2,
    isActive: true,
  },
  {
    _id: catIds.washer,
    name: "เครื่องซักผ้าและอบผ้า",
    slug: "washing-machines",
    icon: "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=200&q=80",
    sortOrder: 3,
    isActive: true,
  },
  {
    _id: catIds.tv,
    name: "ทีวีและเครื่องเสียง",
    slug: "tv-audio",
    icon: "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=200&q=80",
    sortOrder: 4,
    isActive: true,
  },
  {
    _id: catIds.smallAppliance,
    name: "เครื่องใช้ไฟฟ้าขนาดเล็ก",
    slug: "small-appliances",
    icon: "https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=200&q=80",
    sortOrder: 5,
    isActive: true,
  },
];

// 3. ข้อมูลแบรนด์ (Brand)
export const mockBrands = [
  {
    _id: brandIds.samsung,
    name: "Samsung",
    slug: "samsung",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Samsung_Logo.svg/512px-Samsung_Logo.svg.png",
    description: "ผู้นำนวัตกรรมเครื่องใช้ไฟฟ้าอัจฉริยะและสมาร์ทโฮมระดับโลก",
    isFeatured: true,
    sortOrder: 1,
    isActive: true,
  },
  {
    _id: brandIds.lg,
    name: "LG",
    slug: "lg",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/LG_logo_%282015%29.svg/512px-LG_logo_%282015%29.svg.png",
    description: "เทคโนโลยีเครื่องใช้ไฟฟ้าภายในบ้านและระบบอินเวอร์เตอร์ประหยัดพลังงาน",
    isFeatured: true,
    sortOrder: 2,
    isActive: true,
  },
  {
    _id: brandIds.mitsubishi,
    name: "Mitsubishi Electric",
    slug: "mitsubishi-electric",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Mitsubishi-logo.png/512px-Mitsubishi-logo.png",
    description: "มาตรฐานความเย็นทนทานและระบบฟอกอากาศชั้นนำจากญี่ปุ่น",
    isFeatured: true,
    sortOrder: 3,
    isActive: true,
  },
  {
    _id: brandIds.sony,
    name: "Sony",
    slug: "sony",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Sony_logo.svg/512px-Sony_logo.svg.png",
    description: "สุดยอดประสบการณ์ภาพและเสียงระดับโรงภาพยนตร์ภายในบ้าน",
    isFeatured: true,
    sortOrder: 4,
    isActive: true,
  },
  {
    _id: brandIds.dyson,
    name: "Dyson",
    slug: "dyson",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Dyson_logo.svg/512px-Dyson_logo.svg.png",
    description: "วิศวกรรมเครื่องดูดฝุ่นไร้สายและเครื่องฟอกอากาศดีไซน์ล้ำสมัย",
    isFeatured: true,
    sortOrder: 5,
    isActive: true,
  },
];

// 4. ข้อมูลสินค้า 5 รายการ (Product)
export const mockProducts = [
  {
    sku: "AC-MIT-MSY13",
    name: "เครื่องปรับอากาศติดผนัง Mitsubishi Electric รุ่น MSY-KY13VF 12,283 BTU ระบบ Inverter",
    slug: "mitsubishi-electric-msy-ky13vf-12283-btu",
    description:
      "แอร์อินเวอร์เตอร์ประหยัดไฟเบอร์ 5 พร้อมแผ่นกรองฝุ่น PM 2.5 เย็นเร็วเงียบสนิท คอยล์ทองแดงแท้ทนทานต่อทุกสภาพอากาศ",
    categoryId: catIds.aircon,
    brandId: brandIds.mitsubishi,
    price: 21900,
    sale: {
      isActive: true,
      type: "fixed",
      value: 3000, // ลดเหลือ 18,900 บาท
      startsAt: new Date("2026-12-01T00:00:00Z"),
      expiresAt: new Date("2026-12-31T23:59:59Z"),
    },
    images: [
      "https://images.unsplash.com/photo-1631545806609-35d4ae440431?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=800&q=80",
    ],
    attributes: [
      { key: "ขนาดทำความเย็น", value: "12,283 BTU" },
      { key: "ระบบ", value: "Inverter" },
      { key: "ฉลากประหยัดไฟ", value: "เบอร์ 5 (2 ดาว)" },
      { key: "สารทำความเย็น", value: "R32" },
    ],
    status: "active",
    ratingAvg: 4.9,
    ratingCount: 142,
    stock: 25,
  },
  {
    sku: "RF-SAM-RT38",
    name: "ตู้เย็น 2 ประตู Samsung รุ่น RT38CG6420B1ST ความจุ 13.8 คิว Digital Inverter",
    slug: "samsung-rt38cg6420b1st-13-8-cu-ft",
    description:
      "ตู้เย็นดีไซน์เรียบหรูสีดำด้าน เพิ่มพื้นที่จัดเก็บด้วยเทคโนโลยี SpaceMax พร้อมระบบกระจายความเย็นทั่วถึง All-around Cooling",
    categoryId: catIds.refrigerator,
    brandId: brandIds.samsung,
    price: 15990,
    sale: {
      isActive: true,
      type: "percent",
      value: 15, // ลด 15%
      startsAt: new Date("2026-12-01T00:00:00Z"),
      expiresAt: new Date("2026-12-25T23:59:59Z"),
    },
    images: [
      "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=800&q=80",
    ],
    attributes: [
      { key: "ความจุ", value: "13.8 คิว (391 ลิตร)" },
      { key: "ระบบคอมเพรสเซอร์", value: "Digital Inverter" },
      { key: "สี", value: "Black DOI" },
      { key: "รับประกันคอมเพรสเซอร์", value: "20 ปี" },
    ],
    status: "active",
    ratingAvg: 4.8,
    ratingCount: 98,
    stock: 18,
  },
  {
    sku: "WM-LG-FV1410",
    name: "เครื่องซักผ้าฝาหน้า LG รุ่น FV1410S4W ความจุ 10 กก. ระบบ AI DD และ Steam",
    slug: "lg-fv1410s4w-front-load-10kg",
    description:
      "ถนอมผ้าอย่างชาญฉลาดด้วยระบบ AI DD ตรวจสอบชนิดของผ้าและเลือกรูปแบบการหมุนอัตโนมัติ พร้อมฟังก์ชันซักไอน้ำขจัดสารก่อภูมิแพ้",
    categoryId: catIds.washer,
    brandId: brandIds.lg,
    price: 19900,
    sale: {
      isActive: false,
      type: "fixed",
      value: 0,
    },
    images: [
      "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?auto=format&fit=crop&w=800&q=80",
    ],
    attributes: [
      { key: "ความจุซัก", value: "10 กิโลกรัม" },
      { key: "รอบปั่นหมาดสูงสุด", value: "1,400 รอบ/นาที" },
      { key: "มอเตอร์", value: "Inverter Direct Drive" },
      { key: "ฟังก์ชันพิเศษ", value: "Steam / ThinQ Wi-Fi" },
    ],
    status: "active",
    ratingAvg: 4.7,
    ratingCount: 64,
    stock: 12,
  },
  {
    sku: "TV-SNY-K65S30",
    name: "สมาร์ททีวี Sony BRAVIA 3 รุ่น K-65S30 ขนาด 65 นิ้ว 4K HDR Google TV",
    slug: "sony-bravia-3-k-65s30-65-inch-4k",
    description:
      "ชิปประมวลผล 4K HDR Processor X1 ให้สีสันสมจริงกว่าพันล้านเฉดสีด้วย Triluminos Pro รองรับ Dolby Vision และ Dolby Atmos เต็มรูปแบบ",
    categoryId: catIds.tv,
    brandId: brandIds.sony,
    price: 29990,
    sale: {
      isActive: true,
      type: "fixed",
      value: 4000, // ลดเหลือ 25,990 บาท
      startsAt: new Date("2026-12-01T00:00:00Z"),
      expiresAt: new Date("2026-12-31T23:59:59Z"),
    },
    images: [
      "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1461151304267-38535e780c79?auto=format&fit=crop&w=800&q=80",
    ],
    attributes: [
      { key: "ขนาดหน้าจอ", value: "65 นิ้ว" },
      { key: "ความละเอียด", value: "4K Ultra HD (3840 x 2160)" },
      { key: "ระบบปฏิบัติการ", value: "Google TV" },
      { key: "พอร์ตเชื่อมต่อ", value: "HDMI x 4, USB x 2" },
    ],
    status: "active",
    ratingAvg: 4.9,
    ratingCount: 53,
    stock: 9,
  },
  {
    sku: "VC-DYS-V12S",
    name: "เครื่องดูดฝุ่นไร้สาย Dyson V12 Detect Slim Fluffy น้ำหนักเบาพร้อมหัวดูดเลเซอร์",
    slug: "dyson-v12-detect-slim-fluffy",
    description:
      "ตรวจจับฝุ่นขนาดเล็กที่มองไม่เห็นด้วยลำแสงสีเขียว แสดงผลปริมาณและขนาดฝุ่นแบบเรียลไทม์บนหน้าจอ LCD ใช้งานต่อเนื่องสูงสุด 60 นาที",
    categoryId: catIds.smallAppliance,
    brandId: brandIds.dyson,
    price: 23900,
    sale: {
      isActive: true,
      type: "percent",
      value: 10, // ลด 10%
      startsAt: new Date("2026-12-01T00:00:00Z"),
      expiresAt: new Date("2026-12-20T23:59:59Z"),
    },
    images: [
      "https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=800&q=80",
    ],
    attributes: [
      { key: "แรงดูดสูงสุด", value: "150 AW" },
      { key: "ระยะเวลาใช้งาน", value: "สูงสุด 60 นาที" },
      { key: "น้ำหนักตัวเครื่อง", value: "2.2 กิโลกรัม" },
      { key: "ระบบกรองฝุ่น", value: "HEPA กรองอนุภาค 0.1 ไมครอน" },
    ],
    status: "active",
    ratingAvg: 4.8,
    ratingCount: 115,
    stock: 15,
  },
];