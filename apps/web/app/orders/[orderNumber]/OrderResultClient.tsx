"use client";

import { useEffect, useState } from "react";
import OrderConfirmation, { type PaymentOutcome } from "../../components/Checkout/OrderConfirmation";
import { useCart } from "../../lib/cartStore";
import { markOrderChimed, readPendingOrder, type PendingOrder } from "../../lib/checkout/placeOrder";
import { playSuccessSound } from "../../lib/checkout/successSound";

export default function OrderResultClient({ orderNumber, status }: { orderNumber: string; status: PaymentOutcome }) {
  const { clearCart } = useCart();
  const [pending, setPending] = useState<PendingOrder | null>(null);

  useEffect(() => {
    const order = readPendingOrder(orderNumber);
    setPending(order);
    // Only a confirmed payment empties the bag; failed/pending keep it for another attempt.
    if (status !== "success") return;
    clearCart();
    // Only in the tab that just paid, and only once.
    if (order && !order.chimed) return playSuccessSound(() => markOrderChimed(order));
  }, [orderNumber, status, clearCart]);

  return (
    <OrderConfirmation status={status} orderNumber={orderNumber} total={pending?.total} email={pending?.email} />
  );
}
