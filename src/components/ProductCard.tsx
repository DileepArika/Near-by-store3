import { useState } from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import { getDiscountPercent } from '../data/products';
import { Product } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductCardProps {
  product: Product;
  quantityInCart: number;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductCard({
  product,
  quantityInCart,
  onAddToCart,
  onUpdateQuantity,
  onBuyNow,
}: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const discountPercent = getDiscountPercent(product.mrp, product.sellingPrice);
  const savingsAmount = Math.max(0, product.mrp - product.sellingPrice);

  return (
    <article className="bg-white border border-[#E5E7EB] rounded-lg flex flex-col overflow-hidden hover:border-[#CBD5E1] hover:shadow-sm transition-all duration-150">
      {/* Clean 4:3 Product Image Container */}
      <div className="relative aspect-[4/3] w-full bg-[#F8FAFC] border-b border-[#E5E7EB] overflow-hidden">
        {product.imageUrl && !imageError ? (
          <img
            src={product.imageUrl}
            alt={`${product.name} (${product.unit})`}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center"
            loading="lazy"
          />
        ) : (
          <ProductArtwork
            artworkKey={product.artworkKey}
            title={product.name}
            brand={product.brand}
            unit={product.unit}
          />
        )}

        {/* Discount Offer Badge (Amber strictly for offers/ratings) */}
        {discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center px-2 py-0.5 text-[11px] font-bold tracking-tight bg-[#F59E0B] text-[#111827] rounded">
            {discountPercent}% OFF
          </span>
        )}
      </div>

      {/* Product Details */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col">
        {/* Category & Rating Line (Clean unboxed metadata) */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] mb-1.5">
          <span className="truncate">{product.category}</span>
          <span className="inline-flex items-center gap-1 shrink-0 font-medium text-[#111827] tabular-nums">
            <Star
              className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
              aria-hidden="true"
            />
            <span>{product.rating.toFixed(1)}</span>
          </span>
        </div>

        {/* Product Name */}
        <h3 className="text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2 min-h-[2.625rem]">
          {product.name}
        </h3>

        {/* Weight / Unit */}
        <p className="text-xs font-medium text-[#4B5563] mt-1">{product.unit}</p>

        {/* Pricing Row */}
        <div className="mt-3 pt-2.5 border-t border-[#F3F4F6] flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-[#111827] tabular-nums">
              ₹{product.sellingPrice}
            </span>
            {product.mrp > product.sellingPrice && (
              <span className="text-xs text-[#6B7280] line-through tabular-nums">
                ₹{product.mrp}
              </span>
            )}
          </div>
          {savingsAmount > 0 && (
            <span className="text-xs font-medium text-[#0D9488] tabular-nums whitespace-nowrap">
              Save ₹{savingsAmount}
            </span>
          )}
        </div>

        {/* Two Distinct Action Buttons: Add to Cart (or Stepper) + Buy Now */}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {quantityInCart === 0 ? (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="h-10 px-3 text-xs sm:text-sm font-semibold text-[#0D9488] bg-white border border-[#0D9488] rounded-lg hover:bg-[#0D9488]/5 transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              Add to Cart
            </button>
          ) : (
            <div
              className="h-10 flex items-center justify-between border border-[#0D9488] bg-[#F0FDFA] rounded-lg overflow-hidden"
              role="group"
              aria-label={`Quantity of ${product.name}`}
            >
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, quantityInCart - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="w-9 h-full flex items-center justify-center text-[#0D9488] hover:bg-[#0D9488]/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0D9488]"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
              <span className="text-sm font-bold text-[#0F766E] tabular-nums px-1">
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, quantityInCart + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className="w-9 h-full flex items-center justify-center text-[#0D9488] hover:bg-[#0D9488]/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0D9488]"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onBuyNow(product)}
            className="h-10 px-3 text-xs sm:text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#0D9488]"
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}
