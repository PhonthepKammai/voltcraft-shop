import React, { useState } from "react";

export function useWishlist(triggerToast: (msg: string) => void) {
  const [wishlistIds, setWishlistIds] = useState<string[]>(["vc-ac-01", "vc-sc-03"]);

  const toggleWishlist = (productId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        triggerToast("นำออกจากรายการที่ชอบแล้ว");
        return prev.filter((id) => id !== productId);
      } else {
        triggerToast("เพิ่มในรายการที่ชอบแล้ว");
        return [...prev, productId];
      }
    });
  };

  return { wishlistIds, toggleWishlist };
}
