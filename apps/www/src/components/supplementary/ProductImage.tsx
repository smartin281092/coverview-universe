import type { ReactNode } from "react";
import type { SupplementaryProduct } from "@coverview/api-client/supplementary-insurance";
import { supplementaryProductImage } from "@coverview/ui/supplementary-product-images";
import { supplementaryCopy as copy } from "../../content/fr/supplementary";
import { interpolate } from "./supplementary-model";

export function ProductImage({
  product,
  brand,
  variant = "card",
  fallback = null,
}: {
  product: Pick<SupplementaryProduct, "key" | "name">;
  brand: string;
  variant?: "card" | "detail" | "thumbnail";
  fallback?: ReactNode;
}) {
  const src = supplementaryProductImage(product.key);
  if (!src) return fallback;
  return (
    <img
      className={`sc-product-image is-${variant}`}
      src={src}
      alt={
        variant === "thumbnail"
          ? ""
          : interpolate(copy.productImage, { product: product.name, brand })
      }
      width={768}
      height={768}
      decoding="async"
      loading={variant === "detail" ? "eager" : "lazy"}
    />
  );
}
