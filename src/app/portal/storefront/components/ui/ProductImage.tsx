import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_ICONS } from "../../categoryIcons";
import type { ApplianceProduct } from "../../types";

interface ProductImageProps {
  product: Pick<ApplianceProduct, "id" | "image" | "modelCode"> & { category?: ApplianceProduct["category"] };
  alt: string;
  className?: string;
  /** Smaller icon for thumbnails. */
  small?: boolean;
}

/** Product photo, or a category illustration when there is no photo or it fails to load. */
export default function ProductImage({ product, alt, className = "", small = false }: ProductImageProps) {
  // The image URL saved in MongoDB (a file in public/products or an uploaded
  // image served by /api/product-images/<id>); a category illustration if it fails.
  const sources = useMemo(() => [product.image].filter(Boolean), [product.image]);
  const [index, setIndex] = useState(0);
  const src = sources[index];
  const imgRef = useRef<HTMLImageElement>(null);

  // An image that failed before React hydrated never fires onError; detect it after mount.
  useEffect(() => {
    const img = imgRef.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- move to the next source when the current one already failed
    if (img && img.complete && img.naturalWidth === 0) setIndex((i) => i + 1);
  }, [src]);

  if (!src) {
    // const Icon = CATEGORY_ICONS[product.category ?? "All"];
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-ink to-[#3a0d12] text-white ${className}`}
      >
        {/* <Icon className={small ? "h-6 w-6 text-brand" : "h-1/3 w-1/3 max-h-24 max-w-24 text-brand"} strokeWidth={1.5} /> */}
        {!small && <span className="px-2 text-center font-mono text-[10px] text-white/70">{product.modelCode}</span>}
      </div>
    );
  }

  return (
    <img
      key={src}
      ref={imgRef}
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setIndex((i) => i + 1)}
      className={`object-cover ${className}`}
    />
  );
}
