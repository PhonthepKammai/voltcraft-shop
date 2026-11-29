import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY_PER_ITEM } from "@/lib/orderTypes";
import { FLASH_PER_ORDER_LIMIT, useEffectivePrice } from "../hooks/useFlashSale";
import { INSTALLATION_FEE } from "../constants";
import { formatBaht } from "../pricing";
import { productNameTH } from "../th";
import type { CartAddOnField, CartItem } from "../types";
import ProductImage from "./ui/ProductImage";

interface CartItemRowProps {
  item: CartItem;
  onRemove: (productId: string) => void;
  onQuantityChange: (productId: string, delta: number) => void;
  onToggleAddOn: (productId: string, field: CartAddOnField) => void;
}

export default function CartItemRow({ item, onRemove, onQuantityChange, onToggleAddOn }: CartItemRowProps) {
  const { product } = item;
  const name = productNameTH(product);
  const { price, flash } = useEffectivePrice(product);
  const maxQty = flash ? FLASH_PER_ORDER_LIMIT : MAX_QUANTITY_PER_ITEM;
  return (
    <div className="bg-white p-3">
      <div className="flex gap-3">
        <ProductImage product={product} alt={name} small className="h-20 w-20 shrink-0 border border-slate-100" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm text-slate-800">{name}</p>
          <p className="mt-0.5 text-xs text-slate-400">รุ่น {product.modelCode}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-sm text-brand">
              {formatBaht(price)}
              {flash && <span className="ml-1 rounded-sm bg-brand px-1 text-[10px] font-bold italic text-white">FLASH</span>}
            </span>
            <div className="flex items-center border border-slate-300">
              <button type="button" aria-label="ลดจำนวน" onClick={() => onQuantityChange(product.id, -1)}
                className="flex h-7 w-7 items-center justify-center border-r border-slate-300 text-slate-600 hover:bg-slate-50">
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-9 text-center text-sm">{item.quantity}</span>
              <button type="button" aria-label="เพิ่มจำนวน" disabled={item.quantity >= maxQty}
                onClick={() => onQuantityChange(product.id, 1)}
                className="flex h-7 w-7 items-center justify-center border-l border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-[92px] text-xs text-slate-600">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={item.addOnInstallation} onChange={() => onToggleAddOn(product.id, "addOnInstallation")}
            className="h-3.5 w-3.5 accent-brand" />
          ติดตั้งโดยช่าง +{formatBaht(INSTALLATION_FEE)}/เครื่อง
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={item.addOnHaulAway} onChange={() => onToggleAddOn(product.id, "addOnHaulAway")}
            className="h-3.5 w-3.5 accent-brand" />
          รับเครื่องเก่า (ฟรี)
        </label>
        <button type="button" onClick={() => onRemove(product.id)} className="ml-auto text-slate-500 hover:text-brand">
          ลบ
        </button>
      </div>
    </div>
  );
}
