import { ArrowLeft, FileText, Package } from 'lucide-react';
import { Order } from '../types';

interface OrdersViewProps {
  orders: Order[];
  onBackToStore: () => void;
  onSelectOrder: (order: Order) => void;
}

export function OrdersView({
  orders,
  onBackToStore,
  onSelectOrder,
}: OrdersViewProps) {
  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-4xl mx-auto">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#374151] hover:text-[#111827] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </button>

        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827]">
            My Orders & Invoices
          </h1>
          <span className="text-sm text-[#6B7280] tabular-nums">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-lg py-16 px-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#F4F6F8] border border-[#E5E7EB] flex items-center justify-center mb-3">
              <Package className="w-6 h-6 text-[#6B7280]" />
            </div>
            <h2 className="text-base font-semibold text-[#111827]">
              No orders placed yet
            </h2>
            <p className="text-sm text-[#6B7280] mt-1 max-w-sm mx-auto">
              Once you place an order, your delivery slot details and printable GST invoice will appear here.
            </p>
            <button
              type="button"
              onClick={onBackToStore}
              className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
            >
              Browse Store Items
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
              const dateText = new Date(order.createdAt).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <article
                  key={order.id}
                  className="bg-white border border-[#E5E7EB] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-sm font-bold text-[#111827] tabular-nums">
                        #{order.invoiceNumber}
                      </span>
                      <span className="text-xs text-[#6B7280] tabular-nums">
                        {dateText}
                      </span>
                      <span className="text-xs font-semibold text-[#0D9488]">
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B5563]">
                      {itemCount} {itemCount === 1 ? 'item' : 'items'} · Slot:{' '}
                      <span className="font-medium text-[#111827] tabular-nums">
                        {order.deliverySlotLabel}
                      </span>{' '}
                      · {order.paymentDetailLabel}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      Deliver to: {order.deliveryAddress.houseNo},{' '}
                      {order.deliveryAddress.street}, {order.deliveryAddress.city} -{' '}
                      {order.deliveryAddress.pincode}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#F3F4F6]">
                    <span className="text-lg font-bold text-[#111827] tabular-nums">
                      ₹{order.grandTotal}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0D9488] bg-[#F0FDFA] border border-[#0D9488] rounded-lg hover:bg-[#CCFBF1]/50 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>View / Print Invoice</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
