import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { getOrdersCollection } from "@/lib/db";
import { hasAnyRole, isCrossSiteRequest, ORDER_VIEWER_ROLES } from "@/lib/orders";
import { advanceShipment, simulationEnabled, syncShipment } from "@/lib/shipments";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ orderNumber: string }> };
const ORDER_NUMBER_PATTERN = /^VC-\d{8}-[0-9A-F]{6}$/;
const NOT_FOUND = { message: "ไม่พบคำสั่งซื้อนี้" };

/** The order's owner or staff; anyone else gets 404. */
async function findOrder(orderNumber: string) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 }) };
  if (!ORDER_NUMBER_PATTERN.test(orderNumber)) return { error: NextResponse.json(NOT_FOUND, { status: 404 }) };
  const filter = hasAnyRole(user.roles, ORDER_VIEWER_ROLES)
    ? { orderNumber }
    : { orderNumber, userId: new ObjectId(user.id) };
  const order = await (await getOrdersCollection()).findOne(filter);
  if (!order) return { error: NextResponse.json(NOT_FOUND, { status: 404 }) };
  return { order };
}

/** GET /api/orders/{orderNumber}/tracking — where the parcel is now. */
export async function GET(_request: Request, { params }: Context) {
  try {
    const found = await findOrder((await params).orderNumber);
    if ("error" in found) return found.error;
    const tracking = await syncShipment(found.order);
    return NextResponse.json({ tracking, orderStatus: found.order.status });
  } catch (error) {
    console.error("[tracking] read failed", error);
    return NextResponse.json({ message: "โหลดข้อมูลการจัดส่งไม่สำเร็จ" }, { status: 500 });
  }
}

/** POST /api/orders/{orderNumber}/tracking — demo only: jump to the next delivery step now. */
export async function POST(request: Request, { params }: Context) {
  if (isCrossSiteRequest(request)) return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  if (!simulationEnabled()) return NextResponse.json({ message: "ปิดโหมดจำลองการจัดส่งอยู่" }, { status: 403 });
  try {
    const found = await findOrder((await params).orderNumber);
    if ("error" in found) return found.error;
    const result = await advanceShipment(found.order);
    if (!result.ok) return NextResponse.json({ message: result.message }, { status: 409 });
    const tracking = await syncShipment(found.order);
    return NextResponse.json({ tracking, orderStatus: found.order.status });
  } catch (error) {
    console.error("[tracking] advance failed", error);
    return NextResponse.json({ message: "จำลองการจัดส่งไม่สำเร็จ" }, { status: 500 });
  }
}
