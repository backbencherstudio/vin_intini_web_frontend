"use client";

import { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGetTransactionDetailQuery } from "@/feature/slice/admin/subscription/subscriptionApi";
import { Transaction } from "@/feature/slice/admin/subscription/subscriptionType";
import mindUniteLogo from "@/public/logo.png";
import toast from "react-hot-toast";
import { Check, Copy, ExternalLink, Loader2, Printer } from "lucide-react";

interface TransactionInvoiceModalProps {
  open: boolean;
  transactionId: number | null;
  initialData?: Transaction | null;
  onClose: () => void;
}

const money = (amount: string | number | null | undefined, currency = "USD") => {
  const value = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
      Number.isFinite(value) ? value : 0,
    );
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

const date = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—";

const dateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

const STATUS: Record<string, { label: string; className: string }> = {
  succeeded: { label: "Paid", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  partially_refunded: { label: "Partially refunded", className: "bg-slate-100 text-slate-700 ring-slate-200" },
  refunded: { label: "Refunded", className: "bg-slate-100 text-slate-700 ring-slate-200" },
  failed: { label: "Failed", className: "bg-red-50 text-red-700 ring-red-200" },
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 ring-amber-200" },
};

const paymentMethod = (txn: Transaction) => {
  if (txn.payment_platform === "play_store") return "Google Play";
  if (txn.payment_platform === "app_store" || txn.payment_platform === "app_store_other") return "App Store";
  if (!txn.card_last4) return "Card";
  const brand = (txn.card_brand || "Card").replace(/_/g, " ");
  return `${brand.charAt(0).toUpperCase()}${brand.slice(1)} •••• ${txn.card_last4}`;
};

const titleCase = (value?: string | null) =>
  value ? value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—";

export default function TransactionInvoiceModal({
  open,
  transactionId,
  initialData,
  onClose,
}: TransactionInvoiceModalProps) {
  const documentRef = useRef<HTMLDivElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const { currentData, isLoading, isFetching } = useGetTransactionDetailQuery(transactionId ?? 0, {
    skip: !open || !transactionId,
  });

  const detail = currentData?.data?.id === transactionId ? currentData.data : null;
  const txn: Transaction | null = detail ?? (initialData?.id === transactionId ? initialData : null) ?? null;

  const copy = (text: string, key: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 1500);
      })
      .catch(() => toast.error("Could not copy."));
  };

  // Print exactly the document the admin sees, with the app's own styles, in a clean window.
  const print = () => {
    const node = documentRef.current;
    if (!node || !txn) return;
    const win = window.open("", "_blank", "width=900,height=1000");
    if (!win) {
      toast.error("Please allow pop-ups to print or save the invoice as PDF.");
      return;
    }
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join("");
    win.document.write(`<!DOCTYPE html><html><head><base href="${window.location.origin}/"><title>Invoice ${txn.invoice_number ?? ""}</title>${styles}<style>@page{margin:16mm}body{background:#fff}</style></head><body>${node.outerHTML}<script>window.onload=function(){setTimeout(function(){window.print()},200)}</script></body></html>`);
    win.document.close();
  };

  const status = STATUS[txn?.status ?? ""] ?? { label: titleCase(txn?.status), className: "bg-slate-100 text-slate-700 ring-slate-200" };
  const currency = txn?.currency || "USD";
  const refunded = Number(txn?.refunded_amount ?? 0);
  const isBoosting = txn?.type === "boosting";
  const invoiceDate = txn?.paid_at ?? txn?.purchased_at;
  const isReceipt = txn ? ["succeeded", "partially_refunded", "refunded"].includes(txn.status) : true;
  const lineItems =
    txn?.line_items && txn.line_items.length > 0
      ? txn.line_items
      : txn
        ? [{ title: txn.plan?.name ?? txn.boosting?.package_name ?? "Payment", description: "", quantity: 1, unit_price: txn.amount, total: txn.amount }]
        : [];
  const chargedLocally =
    txn?.original_amount && txn.original_currency && txn.original_currency !== currency ? `${Number(txn.original_amount).toFixed(2)} ${txn.original_currency}` : null;

  const references: { label: string; value?: string | null; key: string }[] = txn
    ? [
        { label: "Payment ID", value: txn.transaction_id, key: "pi" },
        { label: "Stripe invoice", value: txn.provider_invoice_id, key: "inv" },
        { label: "Subscription ID", value: txn.subscription?.provider_subscription_id, key: "sub" },
        { label: "Checkout session", value: txn.checkout_session_id, key: "cs" },
      ].filter((r) => r.value)
    : [];

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[92vh] p-0 gap-0 overflow-hidden flex flex-col bg-slate-50">
        <DialogHeader className="px-6 py-4 border-b border-slate-200 bg-white shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div className="min-w-0">
              <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
                Invoice {txn?.invoice_number ?? ""}
                {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {isBoosting ? "Boost payment" : "Subscription payment"}
                {invoiceDate ? ` • ${dateTime(invoiceDate)}` : ""}
              </DialogDescription>
            </div>
            {txn && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copy(txn.invoice_number ?? "", "number")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === "number" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy number
                </button>
                <button
                  type="button"
                  onClick={print}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / PDF
                </button>
                {txn.stripe_dashboard_url && (
                  <a
                    href={txn.stripe_dashboard_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#04A1B7] px-3 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in Stripe
                  </a>
                )}
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {isLoading && !txn ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading invoice…
            </div>
          ) : !txn ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">This invoice could not be loaded.</div>
          ) : (
            <>
              {/* The invoice document: what is printed and what the member's records match. */}
              <div ref={documentRef} className="mx-auto w-full max-w-[720px] rounded-xl border border-slate-200 bg-white p-8 text-slate-800 shadow-sm">
                <div className="flex items-start justify-between gap-6">
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element -- also rendered in the print window */}
                    <img src={mindUniteLogo.src} alt="Mind Unite" className="h-9 w-auto" />
                    <p className="mt-2 text-xs text-slate-500">{txn.issued_by?.tagline ?? "Psychology & Neuroscience Professional Network"}</p>
                    <p className="text-xs text-slate-500">{txn.issued_by?.website ?? "mindunite.com"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-semibold tracking-tight text-slate-900">{isReceipt ? "Invoice" : "Payment record"}</p>
                    <p className="mt-1 text-sm font-medium text-slate-600">{txn.invoice_number}</p>
                    <span className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${status.className}`}>
                      {status.label}
                    </span>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{isReceipt ? "Date paid" : "Date"}</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{date(invoiceDate)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Payment method</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{paymentMethod(txn)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Billed to</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{txn.subscriber?.name}</p>
                    <p className="text-xs text-slate-500 break-all">{txn.subscriber?.email}</p>
                  </div>
                </div>

                <table className="mt-8 w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-500">
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 text-center font-medium">Qty</th>
                      <th className="pb-2 text-right font-medium">Unit price</th>
                      <th className="pb-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, i) => (
                      <tr key={i} className="border-b border-slate-100 align-top">
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-900">{item.title}</p>
                          {item.description && <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>}
                        </td>
                        <td className="py-3 text-center text-slate-700">{item.quantity}</td>
                        <td className="py-3 text-right text-slate-700">{money(item.unit_price, currency)}</td>
                        <td className="py-3 text-right font-medium text-slate-900">{money(item.total, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 ml-auto w-full max-w-xs space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{money(txn.amount, currency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-slate-900">
                    <span>{isReceipt ? "Amount paid" : "Amount"}</span>
                    <span>{money(txn.amount, currency)}</span>
                  </div>
                  {refunded > 0 && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Refunded{txn.refunded_at ? ` (${date(txn.refunded_at)})` : ""}</span>
                        <span>−{money(refunded, currency)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-slate-900">
                        <span>Net</span>
                        <span>{money(txn.net_amount ?? Number(txn.amount) - refunded, currency)}</span>
                      </div>
                    </>
                  )}
                </div>

                <p className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  {txn.payment_platform && txn.payment_platform !== "stripe"
                    ? `Purchased through ${paymentMethod(txn)}, which issues the customer's receipt.${chargedLocally ? ` Charged as ${chargedLocally}.` : ""}`
                    : "Paid by card through Stripe. Amounts in US dollars."}
                </p>
              </div>

              {/* Admin-only references: not part of the printed invoice. */}
              <div className="mx-auto w-full max-w-[720px] rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-900">Payment details</p>
                <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {references.map((ref) => (
                    <div key={ref.key} className="min-w-0">
                      <dt className="text-xs text-slate-500">{ref.label}</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5">
                        <span className="truncate font-mono text-xs text-slate-800" title={ref.value ?? ""}>{ref.value}</span>
                        <button
                          type="button"
                          onClick={() => copy(ref.value ?? "", ref.key)}
                          aria-label={`Copy ${ref.label}`}
                          className="shrink-0 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {copiedKey === ref.key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </dd>
                    </div>
                  ))}
                  {txn.subscription && (
                    <div>
                      <dt className="text-xs text-slate-500">Subscription today</dt>
                      <dd className="mt-0.5 text-slate-800">
                        {txn.subscription.cancel_at_period_end && txn.subscription.status === "active"
                          ? `Canceling • ends ${date(txn.subscription.current_period_end)}`
                          : `${titleCase(txn.subscription.status)}${txn.subscription.current_period_end ? ` • period ends ${date(txn.subscription.current_period_end)}` : ""}`}
                      </dd>
                    </div>
                  )}
                  {txn.boosting && (
                    <>
                      <div>
                        <dt className="text-xs text-slate-500">Campaign</dt>
                        <dd className="mt-0.5 text-slate-800">
                          #{txn.boosting.campaign_id} • {titleCase(txn.boosting.campaign_status)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Boosted item</dt>
                        <dd className="mt-0.5 text-slate-800">{txn.boosting.item?.name ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Runs</dt>
                        <dd className="mt-0.5 text-slate-800">
                          {date(txn.boosting.starts_at)} – {date(txn.boosting.ends_at)} ({txn.boosting.duration_days} days)
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Performance</dt>
                        <dd className="mt-0.5 text-slate-800">
                          {txn.boosting.total_impressions.toLocaleString()} impressions • {txn.boosting.total_clicks.toLocaleString()} clicks
                        </dd>
                      </div>
                    </>
                  )}
                  {chargedLocally && (
                    <div>
                      <dt className="text-xs text-slate-500">Charged by the store</dt>
                      <dd className="mt-0.5 text-slate-800">{chargedLocally}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
