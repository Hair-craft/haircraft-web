import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AccountCard } from "@/components/account/account-parts";
import { CancelOrder } from "@/components/account/cancel-order";
import { ProgressLine, StatusBadge } from "@/components/account/order-parts";
import { ApiUnavailable } from "@/components/api-unavailable";
import { SummaryLines, TotalsList } from "@/components/checkout/checkout-parts";
import { PaymentPanel } from "@/components/checkout/payment-panel";
import { Button, buttonClasses } from "@/components/ui/button";
import { localMobile } from "@/lib/account/rules";
import { isApiError } from "@/lib/api/errors";
import { panelState } from "@/lib/checkout/payment";
import { settings } from "@/lib/env";
import { buyAgainAction } from "@/lib/orders/actions";
import { getOrderDetail, type OrderDetail, type OrderTracking } from "@/lib/orders/api";
import { invoiceHref } from "@/lib/orders/invoice";
import {
  DELIVERED_STATUSES,
  orderDate,
  orderDateTime,
  progressSteps,
  refundText,
  statusMessage,
} from "@/lib/orders/rules";
import { getSession } from "@/lib/session/session";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

const ORDER_NUMBER = /^HC-\d{4,10}$/i;

/** `/account/orders/HC-100001`: one order: progress, payment, tracking, items, cancel. */
export default async function OrderPage({ params }: PageProps<"/account/orders/[orderNumber]">) {
  const { orderNumber: raw } = await params;
  if (!ORDER_NUMBER.test(raw)) notFound();
  const orderNumber = raw.toUpperCase();
  const here = `/account/orders/${orderNumber}`;
  const { accessToken } = await getSession();
  if (!accessToken) redirect(`/sign-in?next=${encodeURIComponent(here)}`);

  let order: OrderDetail | null = null;
  try {
    order = await getOrderDetail(accessToken, orderNumber);
  } catch (error) {
    if (!isApiError(error)) throw error;
    if (error.status === 401 || error.code === "ACCOUNT_SUSPENDED")
      redirect(`/bff/session/end?next=${encodeURIComponent(here)}`);
    // Someone else's order looks the same as one that doesn't exist.
    if (error.status === 404 || error.status === 400) notFound();
  }
  if (!order) return <ApiUnavailable retryHref={here} />;

  const payment = panelState(order);
  const refund = refundText(order.paymentStatus, order.grandTotal);
  const a = order.shippingAddress;
  const cancelled = order.status === "CANCELLED";
  const paidOnline = order.paymentMethod === "ONLINE" && order.paymentStatus === "PAID";

  return (
    <>
      <Link
        href="/account/orders"
        className="text-sm text-muted underline-offset-4 hover:text-deep hover:underline"
      >
        ‹ All orders
      </Link>
      <div className="mt-3 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{order.orderNumber}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="-mt-4 mb-6 text-sm text-muted">Placed on {orderDate(order.placedAt)}</p>

      <div className="flex flex-col gap-5">
        {cancelled ? (
          <AccountCard>
            <h2 className="font-display text-2xl">Cancelled</h2>
            <p className="mt-2 text-sm text-muted">
              {order.cancelledAt ? `On ${orderDateTime(order.cancelledAt)}. ` : ""}
              {order.cancellationReason ? `Reason: ${order.cancellationReason}` : ""}
            </p>
            {refund ? <p className="mt-3 text-sm font-medium">{refund}</p> : null}
          </AccountCard>
        ) : (
          <AccountCard>
            <ProgressLine steps={progressSteps(order)} />
            {statusMessage(order.status) ? (
              <p className="mt-6 rounded-2xl bg-cream px-4 py-3 text-sm">
                {statusMessage(order.status)}
              </p>
            ) : null}
            {order.tracking ? (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mint px-4 py-3 text-sm">
                <p>
                  Sent with <strong>{order.tracking.carrier}</strong>, tracking number{" "}
                  <strong>{order.tracking.trackingNumber}</strong>
                </p>
                {order.tracking.trackingUrl ? (
                  <a
                    href={order.tracking.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium underline underline-offset-4"
                  >
                    Track parcel<span className="sr-only"> (opens a new tab)</span>
                  </a>
                ) : null}
              </div>
            ) : null}
            {order.tracking?.live && order.status === "SHIPPED" ? (
              <LiveTracking tracking={order.tracking} />
            ) : null}
          </AccountCard>
        )}

        {payment === "payable" || payment === "waiting" ? (
          <PaymentPanel
            orderNumber={order.orderNumber}
            amount={order.grandTotal}
            state={payment}
            lastFailureMessage={order.payment.lastFailureMessage}
            autoStart={false}
            scriptUrl={settings().razorpayScriptUrl}
          />
        ) : null}

        <AccountCard className="flex flex-col gap-5">
          <h2 className="font-display text-2xl">Items</h2>
          <SummaryLines
            lines={order.items.map((item, index) => ({
              key: `${index}`,
              name: item.productName,
              slug: item.productId ? item.productSlug : null,
              option: item.variantLabel,
              image: item.imageUrl,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
            }))}
          />
          <TotalsList
            totals={{
              subtotal: order.subtotal,
              discount: order.discountTotal,
              shipping: order.shippingTotal,
              grandTotal: order.grandTotal,
              gstIncluded: order.taxIncluded,
            }}
            couponCode={order.couponCode}
          />
          {DELIVERED_STATUSES.includes(order.status) ? (
            <div className="rounded-2xl bg-mint px-4 py-3 text-sm">
              <p className="font-medium">How was it?</p>
              <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                {[
                  ...new Map(
                    order.items
                      .filter((item) => item.productId)
                      .map((item) => [item.productSlug, item]),
                  ).values(),
                ].map((item) => (
                  <li key={item.productSlug}>
                    <Link
                      href={`/product/${encodeURIComponent(item.productSlug)}/review?back=${encodeURIComponent(here)}`}
                      className="underline underline-offset-4 hover:text-deep"
                    >
                      Review {item.productName}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <form action={buyAgainAction}>
              <input type="hidden" name="orderNumber" value={order.orderNumber} />
              <Button type="submit" variant="secondary">
                Buy again
              </Button>
            </form>
            {order.invoiceNumber && invoiceHref(order.orderNumber) ? (
              <a
                href={invoiceHref(order.orderNumber)!}
                download
                className={buttonClasses("ghost")}
                aria-label={`Download tax invoice ${order.invoiceNumber} (PDF)`}
              >
                Download invoice
              </a>
            ) : null}
          </div>
        </AccountCard>

        <div className="grid gap-5 sm:grid-cols-2">
          <AccountCard>
            <h2 className="font-display text-2xl">Delivery address</h2>
            <address className="mt-3 text-sm not-italic">
              <p className="font-medium">{a.fullName}</p>
              <p className="text-muted">{a.line1}</p>
              {a.line2 ? <p className="text-muted">{a.line2}</p> : null}
              {a.landmark ? <p className="text-muted">Near {a.landmark}</p> : null}
              <p className="text-muted">
                {a.city}, {a.state} {a.postalCode}
              </p>
              <p className="mt-1 text-muted">Mobile: {localMobile(a.phone)}</p>
            </address>
            {order.notes ? (
              <p className="mt-3 text-sm text-muted">
                <span className="font-medium text-deep">Instructions:</span> {order.notes}
              </p>
            ) : null}
          </AccountCard>
          <AccountCard>
            <h2 className="font-display text-2xl">Payment</h2>
            <p className="mt-3 text-sm">
              {order.paymentMethod === "COD" ? "Cash on delivery" : "Online"}
              {paidOnline ? " · Paid" : ""}
            </p>
            {!cancelled && refund ? <p className="mt-2 text-sm">{refund}</p> : null}
            <p className="mt-4 text-sm text-muted">
              Need help with this order?{" "}
              <Link href="/contact" className="underline underline-offset-4 hover:text-deep">
                Contact us
              </Link>{" "}
              or read{" "}
              <Link href="/returns" className="underline underline-offset-4 hover:text-deep">
                Return &amp; refund policy
              </Link>
              .
            </p>
          </AccountCard>
        </div>

        {order.canCancel ? <CancelOrder orderNumber={order.orderNumber} paid={paidOnline} /> : null}
      </div>
    </>
  );
}

/**
 * The courier's latest status, expected delivery and scans, followed through
 * Shiprocket or directly with Delhivery and Blue Dart (owner, 2026-11-05). The
 * page asks the courier again when the
 * last update is over 30 minutes old.
 */
function LiveTracking({ tracking }: { tracking: OrderTracking }) {
  const scans = tracking.scans ?? [];
  return (
    <section
      aria-labelledby="live-tracking"
      className="mt-4 rounded-2xl border border-line px-4 py-4"
    >
      <h3 id="live-tracking" className="sr-only">
        Where your parcel is
      </h3>
      <p className="text-sm">
        <strong>{tracking.status ?? "Waiting for the courier's first scan"}</strong>
        {tracking.expectedDelivery ? (
          <span className="text-muted"> · expected by {orderDate(tracking.expectedDelivery)}</span>
        ) : null}
      </p>
      {scans.length > 0 ? (
        <ol className="mt-3 flex flex-col gap-3 border-l border-line pl-4 text-sm">
          {scans.slice(0, 8).map((scan) => (
            <li key={scan.at + scan.activity} className="relative">
              <span
                aria-hidden
                className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-gold first:bg-deep"
              />
              <span className="block">{scan.activity}</span>
              <span className="block text-xs text-muted">
                {orderDateTime(scan.at)}
                {scan.location ? ` · ${scan.location}` : ""}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {tracking.checkedAt ? (
        <p className="mt-3 text-xs text-muted">Last update {orderDateTime(tracking.checkedAt)}</p>
      ) : null}
    </section>
  );
}
