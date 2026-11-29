export type ProfileTabId =
  | "personal"
  | "addresses"
  | "orders"
  | "warranties"
  | "security";

export type RoleCode = "customer" | "sales" | "warehouse" | "admin";

export type AddressLabelType = "Home" | "Condo" | "Office / Studio";

export type OrderLifecycleStatus =
  | "Awaiting Verification"
  | "Payment Issue"
  | "In Transit"
  | "Delivered & Installed"
  | "Out for Delivery"
  | "Packed"
  | "Processing";

export interface UserProfileData {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  memberId: string;
  joinedDate: string;
  preferredInstallationWindow: string;
  lineNotificationEnabled: boolean;
  smsDispatchAlerts: boolean;
  roles: RoleCode[];
  activeStaffDepartment: string;
}

export interface ApplianceDeliveryAddress {
  id: string;
  label: AddressLabelType;
  recipientName: string;
  recipientPhone: string;
  streetAddress: string;
  districtAndCity: string;
  postalCode: string;
  floorNumber: string;
  freightElevatorAvailable: boolean;
  doorframeWidthCm: number;
  gateAccessNotes: string;
  isDefault: boolean;
}

export interface OrderLineSummary {
  /** Catalog product id (absent for service lines such as installation). */
  productId?: string;
  image?: string;
  sku: string;
  name: string;
  qty: number;
  priceTHB: number;
  serialNumber?: string;
  includesProInstall: boolean;
}

export interface CustomerApplianceOrder {
  id: string;
  orderRef: string;
  purchaseDate: string;
  deliverySlot: string;
  status: OrderLifecycleStatus;
  totalAmountTHB: number;
  paymentMethod: string;
  shippingAddressSummary: string;
  technicianTeam?: string;
  salesNote?: string;
  /** Simulated carrier tracking from the order API. */
  tracking?: import("@/lib/orderTypes").TrackingView;
  items: OrderLineSummary[];
}

export interface DigitalApplianceWarranty {
  id: string;
  applianceName: string;
  modelSku: string;
  serialNumber: string;
  category: string;
  installedDate: string;
  expiryDate: string;
  countdownLabel: string;
  coveragePercentRemaining: number;
  compressorWarrantyYears: number;
  installingTechnician: string;
  breakerSpec: string;
  imageUrl: string;
  lastServiceStatus: string;
}

export type AddressFormState = Omit<ApplianceDeliveryAddress, "id">;

export type ToastTone = "emerald" | "amber" | "blue" | "rose";

export interface ToastState {
  title: string;
  detail?: string;
  tone: ToastTone;
}

export type TriggerToast = (title: string, detail?: string, tone?: ToastTone) => void;

export const ORDER_STATUS_TH: Record<OrderLifecycleStatus, string> = {
  "Awaiting Verification": "รอตรวจสอบ",
  Processing: "กำลังเตรียมสินค้า",
  "Payment Issue": "มีปัญหาการชำระเงิน",
  Packed: "เตรียมพัสดุ",
  "In Transit": "อยู่ระหว่างขนส่ง",
  "Out for Delivery": "กำลังนำส่ง",
  "Delivered & Installed": "จัดส่งสำเร็จ",
};
