import { CheckCircle2, Printer, ShoppingBag } from 'lucide-react';
import { Order } from '../types';
import { Logo } from './Logo';

interface InvoiceViewProps {
  order: Order;
  onContinueShopping: () => void;
  onViewAllOrders: () => void;
}

export function InvoiceView({
  order,
  onContinueShopping,
  onViewAllOrders,
}: InvoiceViewProps) {
  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Order Confirmation Banner (Hidden on Print) */}
      <div className="no-print max-w-3xl mx-auto mb-5 bg-[#F0FDFA] border border-[#99F6E4] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#0D9488] shrink-0 mt-0.5" />
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#111827]">
              Order Confirmed — {order.invoiceNumber}
            </h1>
            <p className="text-xs sm:text-sm text-[#374151] mt-0.5">
              Scheduled for delivery in the{' '}
              <strong className="text-[#111827]">{order.deliverySlotLabel}</strong>{' '}
              slot.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print / Download Invoice</span>
          </button>
          <button
            type="button"
            onClick={onContinueShopping}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#111827] bg-white border border-[#E5E7EB] hover:bg-[#F4F6F8] rounded-lg transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Continue Shopping</span>
          </button>
        </div>
      </div>

      {/* Authentic Indian Retail Tax Invoice Sheet */}
      <section
        aria-label="Payment Invoice"
        className="print-invoice-sheet max-w-3xl mx-auto bg-white border border-[#E5E7EB] rounded-lg overflow-hidden"
      >
        {/* Store Header & GSTIN */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-[#F9FAFB]">
          <div>
            <Logo />
            <p className="mt-2.5 text-xs text-[#4B5563] leading-relaxed">
              Shop 14, Ground Floor, 100 Feet Road, Indiranagar
              <br />
              Bengaluru, Karnataka - 560038 · Phone: +91 80 4123 9800
            </p>
            <p className="mt-1 text-xs font-semibold text-[#111827] tabular-nums">
              GSTIN: 29AABCN4821K1Z5
            </p>
          </div>

          <div className="sm:text-right">
            <span className="inline-block text-xs font-bold tracking-wider uppercase text-[#0D9488]">
              Tax Invoice / Retail Bill
            </span>
            <p className="mt-1 text-lg font-bold text-[#111827] tabular-nums">
              #{order.invoiceNumber}
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
              Date: {formattedDate}
            </p>
          </div>
        </div>

        {/* Metadata Grid: Billed To + Delivery & Payment Info */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Billed & Delivered To
            </p>
            <p className="mt-1.5 font-bold text-[#111827]">
              {order.deliveryAddress.fullName}
            </p>
            <p className="text-xs text-[#4B5563] mt-0.5 tabular-nums">
              Mobile: +91 {order.deliveryAddress.mobile}
            </p>
            <p className="text-xs text-[#374151] mt-1 leading-relaxed">
              {order.deliveryAddress.houseNo}, {order.deliveryAddress.street}
              {order.deliveryAddress.landmark
                ? `, Near ${order.deliveryAddress.landmark}`
                : ''}
              <br />
              {order.deliveryAddress.city} -{' '}
              <span className="tabular-nums font-medium">
                {order.deliveryAddress.pincode}
              </span>
            </p>
          </div>

          <div className="sm:text-right space-y-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Delivery Slot
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#111827] tabular-nums">
                {order.deliverySlotLabel}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Payment Mode
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                {order.paymentDetailLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <th className="py-3 pl-6 pr-2 w-10">#</th>
                <th className="py-3 px-3">Item Description</th>
                <th className="py-3 px-3 text-right">Qty</th>
                <th className="py-3 px-3 text-right">Unit Price</th>
                <th className="py-3 pl-3 pr-6 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-sm">
              {order.items.map((item, idx) => (
                <tr key={item.productId}>
                  <td className="py-3 pl-6 pr-2 text-xs text-[#6B7280] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-[#111827]">{item.name}</p>
                    <p className="text-xs text-[#6B7280]">{item.unit}</p>
                  </td>
                  <td className="py-3 px-3 text-right font-medium text-[#111827] tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-right text-[#4B5563] tabular-nums">
                    ₹{item.unitPrice}
                  </td>
                  <td className="py-3 pl-3 pr-6 text-right font-semibold text-[#111827] tabular-nums">
                    ₹{item.lineTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Totals */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-t border-[#E5E7EB] bg-[#F9FAFB] flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="text-xs text-[#6B7280] space-y-1 max-w-xs">
            <p className="font-semibold text-[#374151]">
              Declaration & Store Terms
            </p>
            <p>
              All prices are inclusive of applicable GST. Thank you for shopping
              locally with Near by Store.
            </p>
          </div>

          <div className="w-full sm:w-64 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#4B5563]">
              <span>Subtotal</span>
              <span className="font-medium text-[#111827] tabular-nums">
                ₹{order.subtotal}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#4B5563]">
              <span>Delivery Fee</span>
              <span className="font-medium text-[#111827] tabular-nums">
                {order.deliveryFee === 0 ? '₹0 (Free)' : `₹${order.deliveryFee}`}
              </span>
            </div>
            {order.totalSavings > 0 && (
              <div className="flex items-center justify-between text-[#0D9488] text-xs">
                <span>Total MRP Savings</span>
                <span className="font-semibold tabular-nums">
                  ₹{order.totalSavings}
                </span>
              </div>
            )}
            <div className="pt-2 border-t border-[#D1D5DB] flex items-center justify-between text-base font-bold text-[#111827]">
              <span>Grand Total</span>
              <span className="tabular-nums">₹{order.grandTotal}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Secondary Actions (Hidden on Print) */}
      <div className="no-print max-w-3xl mx-auto mt-4 flex items-center justify-between text-xs text-[#6B7280]">
        <button
          type="button"
          onClick={onViewAllOrders}
          className="font-semibold text-[#0D9488] hover:underline cursor-pointer"
        >
          View All My Orders & Invoices
        </button>
        <span>Printed invoices exclude navigation & page chrome.</span>
      </div>
    </main>
  );
}
