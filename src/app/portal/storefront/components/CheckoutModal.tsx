import { useEffect, useRef, useState, type FormEvent } from "react";
import { Ticket } from "lucide-react";
import { ArrowLeft, MapPin, LogIn, AlertTriangle, Banknote, Landmark } from "lucide-react";
import VoltCraftLogo from "@/components/VoltCraftLogo";
import type { CreateOrderRequest, OrderPaymentMethod, OrderQuote, OrderView } from "@/lib/orderTypes";
import type { CouponsApi } from "../hooks/useCoupons";
import { useFlashPriceMap } from "../hooks/useFlashSale";
import VoucherTicket from "./VoucherTicket";
import { INSTALLATION_FEE } from "../constants";
import { formatBaht } from "../pricing";
import { productNameTH } from "../th";
import type { CartCalculations, CartItem } from "../types";
import ProductImage from "./ui/ProductImage";

interface CheckoutModalProps {
  coupons: CouponsApi;
  cart: CartItem[];
  cartCalculations: CartCalculations;
  onClose: () => void;
  onSuccess: (order: OrderView) => void;
}

type AuthState = "checking" | "signed-in" | "signed-out";
type ShippingForm = CreateOrderRequest["shipping"];

const EMPTY_SHIPPING: ShippingForm = { fullName: "", phone: "", addressLine: "", district: "", province: "", postalCode: "", note: "" };

const INPUT_CLASS =
  "h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500";

const PAYMENT_OPTIONS: Array<{ id: OrderPaymentMethod; title: string; detail: string; icon: typeof Banknote }> = [
  { id: "cod", title: "เก็บเงินปลายทาง", detail: "ชำระเงินสดกับพนักงานเมื่อได้รับสินค้า", icon: Banknote },
  { id: "bank_transfer", title: "โอนเงินผ่านธนาคาร", detail: "ฝ่ายขายจะติดต่อแจ้งเลขบัญชีหลังตรวจสอบคำสั่งซื้อ", icon: Landmark },
];

function newIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function validate(form: ShippingForm): string | null {
  if (form.fullName.trim().length < 2) return "กรุณากรอกชื่อผู้รับ (อย่างน้อย 2 ตัวอักษร)";
  if (!/^[0-9+\-\s()]{9,20}$/.test(form.phone.trim())) return "กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง";
  if (form.addressLine.trim().length < 5) return "กรุณากรอกที่อยู่จัดส่ง";
  if (form.district.trim().length < 2) return "กรุณากรอกเขต/อำเภอ";
  if (form.province.trim().length < 2) return "กรุณากรอกจังหวัด";
  if (!/^\d{5}$/.test(form.postalCode.trim())) return "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก";
  return null;
}

/** Full-screen checkout page: address, items, payment method, summary and place-order button. */
export default function CheckoutModal({ cart, cartCalculations, coupons, onClose, onSuccess }: CheckoutModalProps) {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [shipping, setShipping] = useState<ShippingForm>(EMPTY_SHIPPING);
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Coupon & server quote (Flash Sale prices + discount, decided by the server).
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [showVouchers, setShowVouchers] = useState(false);
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteVersion, setQuoteVersion] = useState(0);
  const flashPrices = useFlashPriceMap();
  // One key per checkout attempt, so a double submit can't create two orders.
  const idempotencyKey = useRef(newIdempotencyKey());

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) return setAuthState("signed-out");
        const data = (await response.json()) as { user?: { name?: string } };
        setAuthState("signed-in");
        const name = data.user?.name;
        if (name) setShipping((prev) => (prev.fullName ? prev : { ...prev, fullName: name }));
        // Fill in the default address saved under "ที่อยู่ของฉัน" (users.addresses).
        const account = await fetch("/api/account", { cache: "no-store" })
          .then((r) => (r.ok ? (r.json() as Promise<{ addresses?: Array<Record<string, string | boolean>> }>) : null))
          .catch(() => null);
        const saved = account?.addresses?.find((a) => a.isDefault);
        if (active && saved) {
          setShipping((prev) =>
            prev.addressLine
              ? prev
              : {
                  ...prev,
                  fullName: String(saved.fullName),
                  phone: String(saved.phone),
                  addressLine: [saved.addressLine, saved.floor ? `ชั้น ${saved.floor}` : ""].filter(Boolean).join(" "),
                  district: String(saved.district),
                  province: String(saved.province),
                  postalCode: String(saved.postalCode),
                  note: prev.note || String(saved.note ?? ""),
                }
          );
        }
      })
      .catch(() => active && setAuthState("signed-out"));
    return () => {
      active = false;
    };
  }, []);

  const signInHref = `/portal/auth?next=${encodeURIComponent(
    `${typeof window === "undefined" ? "/" : window.location.pathname}?checkout=1`
  )}`;

  const update = (field: keyof ShippingForm) => (value: string) => setShipping((prev) => ({ ...prev, [field]: value }));

  const cartPayload = cart.map((item) => ({
    productId: item.product.id,
    quantity: item.quantity,
    addOnInstallation: item.addOnInstallation,
    addOnHaulAway: item.addOnHaulAway,
  }));
  const cartKey = JSON.stringify(cartPayload);

  // Ask the server for the real price whenever the cart or coupon changes.
  useEffect(() => {
    if (cart.length === 0) return;
    let active = true;
    fetch("/api/orders/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: JSON.parse(cartKey), ...(couponCode ? { couponCode } : {}) }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as OrderQuote & { message?: string };
        if (!active) return;
        if (!res.ok) {
          setQuote(null);
          setErrorMessage(data.message ?? "คำนวณยอดไม่สำเร็จ");
          return;
        }
        setQuote(data);
        if (data.couponError) {
          setCouponMessage(data.couponError);
          setCouponCode(null);
        } else if (couponCode) {
          setCouponMessage(`ใช้โค้ด ${couponCode} แล้ว ลด ${formatBaht(data.pricing.discount)}`);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [cartKey, couponCode, quoteVersion, cart.length]);

  // Client estimate (shown until the server quote arrives).
  const unitPriceTHB = (productId: string, fallbackUSD: number) => {
    const quoted = quote?.items.find((q) => q.productId === productId);
    return (quoted ? quoted.unitPrice : fallbackUSD);
  };
  const subtotal = cart.reduce((s, i) => s + unitPriceTHB(i.product.id, flashPrices[i.product.id] ?? i.product.price) * i.quantity, 0);
  const installCount = quote?.pricing.installCount ?? cartCalculations.installCount;
  const installTHB = INSTALLATION_FEE * installCount;
  const shippingTHB = (quote?.pricing.shippingFee ?? cartCalculations.shippingFee);
  const discount = quote?.pricing.discount ?? 0;
  const total = quote?.pricing.total ?? cartCalculations.finalTotal;

  const applyCode = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setCouponMessage(null);
    setCouponCode(clean);
    setShowVouchers(false);
  };
  const usableCoupons = coupons.coupons.filter((c) => c.claimed && c.usedByMe < c.perUserLimit);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    const problem = validate(shipping);
    if (problem) {
      setErrorMessage(problem);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    const payload: CreateOrderRequest = {
      // Only ids, quantities and add-on choices are sent; the server prices the order.
      items: cartPayload,
      shipping: { ...shipping, note: shipping.note?.trim() || undefined },
      paymentMethod,
      idempotencyKey: idempotencyKey.current,
      ...(couponCode ? { couponCode } : {}),
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { order?: OrderView; message?: string };
      if (response.status === 401) {
        setAuthState("signed-out");
        setErrorMessage(data.message ?? "กรุณาเข้าสู่ระบบก่อนสั่งซื้อ");
        return;
      }
      if (!response.ok || !data.order) {
        setErrorMessage(data.message ?? "สั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        // Prices, Flash Sale stock or the coupon may have changed: refresh the quote.
        idempotencyKey.current = newIdempotencyKey();
        setQuoteVersion((v) => v + 1);
        return;
      }
      onSuccess(data.order);
    } catch {
      setErrorMessage("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#f5f5f5]" role="dialog" aria-label="ทำการสั่งซื้อ">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:h-20">
          <button type="button" onClick={onClose} disabled={isSubmitting} aria-label="กลับไปที่ร้าน"
            className="flex h-9 w-9 items-center justify-center text-brand disabled:opacity-50 sm:hidden">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="hidden sm:inline"><VoltCraftLogo /></span>
          <span className="hidden h-8 w-px bg-brand sm:block" />
          <h1 className="text-lg text-brand sm:text-xl">ทำการสั่งซื้อ</h1>
          <button type="button" onClick={onClose} disabled={isSubmitting}
            className="ml-auto hidden text-sm text-slate-500 hover:text-brand disabled:opacity-50 sm:block">
            ← กลับไปที่ร้าน
          </button>
        </div>
      </header>

      <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-5xl space-y-3 px-2 py-4 sm:px-4">
        {/* Address */}
        <section className="overflow-hidden rounded-sm bg-white">
          <div className="h-[3px] bg-[repeating-linear-gradient(45deg,#121212_0,#121212_33px,transparent_0,transparent_41px,#e11d2a_0,#e11d2a_74px,transparent_0,transparent_82px)]" />
          <div className="p-4 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg text-brand">
              <MapPin className="h-5 w-5" /> ที่อยู่ในการจัดส่ง
            </h2>

            {authState === "checking" && <p className="py-6 text-center text-sm text-slate-500">กำลังตรวจสอบบัญชี...</p>}

            {authState === "signed-out" && (
              <div className="rounded-sm border border-dashed border-brand bg-brand-soft p-6 text-center">
                <LogIn className="mx-auto h-8 w-8 text-brand" />
                <p className="mt-2 font-medium text-slate-900">กรุณาเข้าสู่ระบบเพื่อสั่งซื้อ</p>
                <p className="mt-1 text-sm text-slate-600">สินค้าในรถเข็นจะยังอยู่ และจะกลับมาหน้านี้หลังเข้าสู่ระบบ</p>
                {errorMessage && <p className="mt-2 text-sm text-red-600">{errorMessage}</p>}
                <a href={signInHref} className="mt-4 inline-flex h-10 items-center rounded-sm bg-brand px-8 text-sm text-white hover:bg-brand-dark">
                  เข้าสู่ระบบ / สมัครใหม่
                </a>
              </div>
            )}

            {authState === "signed-in" && (
              <fieldset disabled={isSubmitting} className="grid gap-3 sm:grid-cols-2">
                <input aria-label="ชื่อผู้รับ" placeholder="ชื่อ-นามสกุลผู้รับ *" autoComplete="name" maxLength={100}
                  className={INPUT_CLASS} value={shipping.fullName} onChange={(e) => update("fullName")(e.target.value)} />
                <input aria-label="เบอร์โทรศัพท์" type="tel" inputMode="tel" placeholder="หมายเลขโทรศัพท์ *" autoComplete="tel" maxLength={20}
                  className={INPUT_CLASS} value={shipping.phone} onChange={(e) => update("phone")(e.target.value)} />
                <input aria-label="ที่อยู่" placeholder="บ้านเลขที่ อาคาร ถนน *" autoComplete="street-address" maxLength={300}
                  className={`${INPUT_CLASS} sm:col-span-2`} value={shipping.addressLine} onChange={(e) => update("addressLine")(e.target.value)} />
                <input aria-label="เขต/อำเภอ" placeholder="เขต / อำเภอ *" autoComplete="address-level3" maxLength={100}
                  className={INPUT_CLASS} value={shipping.district} onChange={(e) => update("district")(e.target.value)} />
                <input aria-label="จังหวัด" placeholder="จังหวัด *" autoComplete="address-level1" maxLength={100}
                  className={INPUT_CLASS} value={shipping.province} onChange={(e) => update("province")(e.target.value)} />
                <input aria-label="รหัสไปรษณีย์" placeholder="รหัสไปรษณีย์ *" inputMode="numeric" autoComplete="postal-code" maxLength={5}
                  className={INPUT_CLASS} value={shipping.postalCode} onChange={(e) => update("postalCode")(e.target.value.replace(/\D/g, ""))} />
                <input aria-label="หมายเหตุ" placeholder="หมายเหตุถึงผู้ส่ง เช่น ชั้น ลิฟต์ขนของ (ไม่บังคับ)" maxLength={300}
                  className={INPUT_CLASS} value={shipping.note ?? ""} onChange={(e) => update("note")(e.target.value)} />
              </fieldset>
            )}
          </div>
        </section>

        {/* Items */}
        <section className="rounded-sm bg-white">
          <div className="hidden grid-cols-[1fr_120px_80px_120px] gap-2 px-6 pt-5 text-sm text-slate-500 sm:grid">
            <span className="text-lg text-slate-900">สั่งซื้อสินค้าแล้ว</span>
            <span className="text-right">ราคาต่อหน่วย</span>
            <span className="text-right">จำนวน</span>
            <span className="text-right">รายการย่อย</span>
          </div>
          <h2 className="px-4 pt-4 text-base text-slate-900 sm:hidden">สินค้าที่สั่งซื้อ</h2>
          <ul className="divide-y divide-dashed divide-slate-200 px-4 sm:px-6">
            {cart.map((item) => {
              const unit = unitPriceTHB(item.product.id, flashPrices[item.product.id] ?? item.product.price);
              const isFlash = Boolean(quote?.items.find((q) => q.productId === item.product.id)?.flashRoundId ?? flashPrices[item.product.id]);
              const name = productNameTH(item.product);
              return (
                <li key={item.product.id} className="grid grid-cols-[1fr_auto] items-center gap-2 py-4 text-sm sm:grid-cols-[1fr_120px_80px_120px]">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProductImage product={item.product} alt={name} small className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-slate-800">
                        {isFlash && <span className="mr-1 rounded-sm bg-brand px-1 text-[10px] font-bold italic text-white">FLASH</span>}
                        {name}
                      </p>
                      {(item.addOnInstallation || item.addOnHaulAway) && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {[item.addOnInstallation && "ติดตั้งโดยช่าง", item.addOnHaulAway && "รับเครื่องเก่า"].filter(Boolean).join(" • ")}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 sm:hidden">{formatBaht(unit)} × {item.quantity}</p>
                    </div>
                  </div>
                  <span className="hidden text-right sm:block">{formatBaht(unit)}</span>
                  <span className="hidden text-right sm:block">{item.quantity}</span>
                  <span className="text-right">{formatBaht(unit * item.quantity)}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 border-t border-dashed border-slate-200 bg-[#fafdff] px-4 py-4 text-sm sm:px-6">
            <span className="text-slate-500">
              ค่าติดตั้ง ({installCount} เครื่อง): <span className="text-slate-800">{formatBaht(installTHB)}</span>
            </span>
            <span className="text-slate-500">
              ค่าจัดส่ง: <span className={shippingTHB === 0 ? "text-emerald-600" : "text-slate-800"}>{shippingTHB === 0 ? "ฟรี" : formatBaht(shippingTHB)}</span>
            </span>
          </div>
        </section>

        {/* Voucher */}
        <section className="rounded-sm bg-white p-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base text-slate-900">
              <Ticket className="h-5 w-5 text-brand" /> โค้ดส่วนลด VoltCraft
            </h2>
            <div className="flex items-center gap-3 text-sm">
              {couponCode && discount > 0 && (
                <span className="rounded-sm border border-brand px-2 py-0.5 text-brand">
                  {couponCode} -{formatBaht(discount)}
                </span>
              )}
              {couponCode && (
                <button type="button" onClick={() => { setCouponCode(null); setCouponMessage(null); }} className="text-slate-500 hover:text-brand">
                  ยกเลิก
                </button>
              )}
              <button type="button" onClick={() => setShowVouchers((v) => !v)} className="text-sky-700 hover:underline">
                {showVouchers ? "ปิด" : "เลือกโค้ด"}
              </button>
            </div>
          </div>
          {couponMessage && <p className={`mt-2 text-xs ${couponCode ? "text-emerald-600" : "text-red-600"}`}>{couponMessage}</p>}
          {showVouchers && (
            <div className="mt-3 space-y-3 rounded-sm bg-[#fafafa] p-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyCode(couponInput);
                }}
                className="flex gap-2"
              >
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="กรอกโค้ดส่วนลด"
                  aria-label="โค้ดส่วนลด"
                  maxLength={40}
                  className={INPUT_CLASS}
                />
                <button type="submit" className="h-10 shrink-0 rounded-sm bg-brand px-5 text-sm text-white hover:bg-brand-dark">ใช้โค้ด</button>
              </form>
              {authState !== "signed-in" && <p className="text-xs text-slate-500">เข้าสู่ระบบเพื่อดูและใช้โค้ดส่วนลดของคุณ</p>}
              {usableCoupons.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {usableCoupons.map((c) => (
                    <VoucherTicket
                      key={c.code}
                      coupon={c}
                      action={
                        <button type="button" onClick={() => applyCode(c.code)}
                          className="shrink-0 rounded-sm border border-brand px-3 py-1 text-xs text-brand hover:bg-brand-soft">
                          ใช้
                        </button>
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Payment & summary */}
        <section className="rounded-sm bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
            <h2 className="shrink-0 text-lg text-slate-900">วิธีการชำระเงิน</h2>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_OPTIONS.map(({ id, title, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setPaymentMethod(id)}
                  aria-pressed={paymentMethod === id}
                  className={`relative flex h-10 items-center gap-2 rounded-sm border px-4 text-sm ${
                    paymentMethod === id ? "border-brand text-brand" : "border-slate-300 text-slate-700 hover:border-brand"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {title}
                  {paymentMethod === id && (
                    <span className="absolute bottom-0 right-0 h-0 w-0 border-b-[12px] border-l-[12px] border-b-brand border-l-transparent" />
                  )}
                </button>
              ))}
            </div>
          </div>
          <p className="px-4 pt-3 text-xs text-slate-500 sm:px-6">
            {PAYMENT_OPTIONS.find((o) => o.id === paymentMethod)?.detail} • ไม่มีการตัดเงินออนไลน์
          </p>

          <dl className="ml-auto max-w-sm space-y-2 px-4 py-4 text-sm sm:px-6">
            <div className="flex justify-between text-slate-500"><dt>รวมการสั่งซื้อ</dt><dd className="text-slate-800">{formatBaht(subtotal)}</dd></div>
            <div className="flex justify-between text-slate-500"><dt>ค่าติดตั้ง</dt><dd className="text-slate-800">{formatBaht(installTHB)}</dd></div>
            <div className="flex justify-between text-slate-500"><dt>ค่าจัดส่ง</dt><dd className="text-slate-800">{shippingTHB === 0 ? "ฟรี" : formatBaht(shippingTHB)}</dd></div>
            {discount > 0 && (
              <div className="flex justify-between text-slate-500"><dt>ส่วนลดโค้ด {couponCode}</dt><dd className="text-brand">-{formatBaht(discount)}</dd></div>
            )}
            <div className="flex items-center justify-between pt-2 text-slate-500">
              <dt>ยอดชำระเงินทั้งหมด</dt>
              <dd className="text-2xl font-medium text-brand">{formatBaht(total)}</dd>
            </div>
          </dl>

          {errorMessage && authState === "signed-in" && (
            <div role="alert" className="mx-4 mb-3 flex items-start gap-2 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:mx-6">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {errorMessage}
            </div>
          )}

          <div className="flex flex-col items-stretch justify-between gap-3 border-t border-dashed border-slate-200 bg-[#fffefb] p-4 sm:flex-row sm:items-center sm:p-6">
            <p className="text-xs text-slate-500">ยอดสุดท้ายคำนวณโดยระบบอีกครั้งเมื่อกดสั่งสินค้า</p>
            <button
              type="submit"
              disabled={isSubmitting || authState !== "signed-in" || cart.length === 0}
              className="flex h-11 items-center justify-center gap-2 rounded-sm bg-brand px-14 text-sm text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {isSubmitting ? "กำลังสั่งซื้อ..." : "สั่งสินค้า"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
