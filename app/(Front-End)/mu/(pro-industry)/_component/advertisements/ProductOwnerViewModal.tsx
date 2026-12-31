"use client";

import RootDialog from "@/components/reusable/RootDialog";
import { useGetAdvertisemetEditeQuery } from "@/feature/slice/jobs/advertisementSlice";
import { sanitizeHtml } from "@/lib/utils";
import dayjs from "dayjs";
import { BarChart3, Check, Copy, ExternalLink, Pencil, X, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

interface ProductOwnerViewModalProps {
  productId: number | string | null;
  onClose: () => void;
  /** False once the Industry Pro plan has ended: the product can then be viewed, not edited. */
  canManage: boolean;
  /** Opens the insights of the product's running boost. */
  onOpenInsights?: (campaignId: number) => void;
}

const label = (value?: string | null) =>
  value
    ? value
        .split(/[_\s-]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")
    : null;

const externalUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

const STATUS_STYLE: Record<string, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  inactive: "border-rose-200 bg-rose-50 text-rose-700",
  draft: "border-slate-200 bg-slate-100 text-slate-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
};

/** The company's own view of one of its products: what it shows, how it is doing, what to do next. */
export default function ProductOwnerViewModal({
  productId,
  onClose,
  canManage,
  onOpenInsights,
}: ProductOwnerViewModalProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { data, isLoading, isError } = useGetAdvertisemetEditeQuery(productId ?? "", {
    skip: !productId,
    refetchOnMountOrArgChange: true,
  });
  const product = data?.data || data;

  const status = String(product?.status || "draft").toLowerCase();
  const isRejected = status === "rejected";
  const isBoosted = Boolean(product?.is_boosted || (product?.boost_days_left ?? 0) > 0);
  const views = Number(product?.views_count ?? 0);
  // A visitor is counted once and a view every time, so there are never more visitors than views.
  const visitors = Math.min(Number(product?.unique_views_count ?? 0), views);
  const description = String(product?.description || "");
  const plainLength = description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;
  const networkLabel = product?.network_label || label(product?.network_type);
  const meta = [networkLabel, label(product?.industry_type), product?.category_name]
    .filter(Boolean)
    .join(" · ");
  const tags: string[] = Array.isArray(product?.tags) ? product.tags.filter(Boolean) : [];

  const copyId = async () => {
    if (!product?.product_id) return;
    try {
      await navigator.clipboard.writeText(String(product.product_id));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // The clipboard can be unavailable; the ID stays visible to copy by hand.
    }
  };

  return (
    <RootDialog
      open={Boolean(productId)}
      setOpen={(open) => !open && onClose()}
      hideCloseButton
      className="rounded-2xl sm:max-w-3xl"
      ariaLabel="Product details"
      ariaDescription="Your product, how it is performing and its contact details"
    >
      <div className="flex max-h-[90vh] flex-col bg-white">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-borderColor/70 px-6 py-4">
          <h2 className="text-lg font-bold text-headerColor">Product details</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-grayColor1 transition-colors hover:bg-slate-100 hover:text-headerColor"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-descriptionColor">
              <span className="block h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-primaryColor" />
              Loading product...
            </div>
          ) : isError || !product ? (
            <p className="py-20 text-center text-sm text-descriptionColor">
              This product could not be loaded. Please try again.
            </p>
          ) : (
            <div className="space-y-6">
              {/* Summary */}
              <section className="flex flex-col gap-5 sm:flex-row">
                <div className="flex h-44 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-borderColor/70 bg-white sm:w-44">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.product_name || "Product"}
                      width={176}
                      height={176}
                      sizes="352px"
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-primaryColor">
                      {(product.product_name || "P").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        STATUS_STYLE[status] || STATUS_STYLE.draft
                      }`}
                    >
                      {status}
                    </span>
                    {isBoosted && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                        <Zap className="h-3 w-3 fill-purple-600 text-purple-600" />
                        Boosted{product.boost_remaining_text ? ` · ${product.boost_remaining_text}` : ""}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-xl leading-snug font-bold wrap-break-word text-headerColor">
                    {product.product_name}
                  </h3>
                  {meta && <p className="mt-1 text-sm text-descriptionColor">{meta}</p>}
                  <p className="mt-1 text-xs text-grayColor1">
                    Listed {product.created_at ? dayjs(product.created_at).format("MMM D, YYYY") : "—"}
                    {product.product_id && (
                      <>
                        {" · "}
                        <button
                          type="button"
                          onClick={copyId}
                          title="Copy product ID"
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-descriptionColor hover:text-headerColor"
                        >
                          ID {product.product_id}
                          {copied ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </>
                    )}
                  </p>

                  {isRejected && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      <p className="font-semibold">Rejected by admin and hidden from Mind Unite</p>
                      <p className="mt-0.5">{product.rejection_reason || "No reason was given."}</p>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {canManage && !isRejected && (
                      <Link
                        href={`/mu/products/${product.id}/edit`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primaryColor px-3.5 text-sm font-medium text-white transition-colors hover:bg-primaryColor/90"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit product
                      </Link>
                    )}
                    {isBoosted && product.ad_campaign_id && onOpenInsights && (
                      <button
                        type="button"
                        onClick={() => onOpenInsights(Number(product.ad_campaign_id))}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-borderColor bg-white px-3.5 text-sm font-medium text-headerColor transition-colors hover:bg-slate-50"
                      >
                        <BarChart3 className="h-4 w-4" />
                        Boost insights
                      </button>
                    )}
                    {product.product_url && (
                      <a
                        href={externalUrl(product.product_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-borderColor bg-white px-3.5 text-sm font-medium text-headerColor transition-colors hover:bg-slate-50"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Visit product page
                      </a>
                    )}
                  </div>
                </div>
              </section>

              {/* Performance */}
              <section className="grid grid-cols-3 gap-3">
                {[
                  { name: "Views", value: views, hint: "Every time the product was opened" },
                  { name: "Unique visitors", value: visitors, hint: "Different people who opened it" },
                  { name: "Likes", value: Number(product.likes_count ?? 0) },
                ].map((stat) => (
                  <div key={stat.name} className="rounded-xl bg-slate-50 px-4 py-3" title={stat.hint}>
                    <p className="text-xs font-medium text-grayColor1">{stat.name}</p>
                    <p className="mt-0.5 text-xl font-bold text-headerColor tabular-nums">
                      {stat.value.toLocaleString()}
                    </p>
                  </div>
                ))}
              </section>

              {/* About */}
              <section>
                <h4 className="text-sm font-semibold text-headerColor">About this product</h4>
                {description ? (
                  <>
                    <div
                      className={`prose prose-sm mt-2 max-w-none text-sm leading-relaxed text-descriptionColor ${
                        plainLength > 280 && !expanded ? "line-clamp-4" : ""
                      }`}
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(description) }}
                    />
                    {plainLength > 280 && (
                      <button
                        type="button"
                        onClick={() => setExpanded((value) => !value)}
                        className="mt-1 cursor-pointer text-sm font-semibold text-primaryColor hover:underline"
                      >
                        {expanded ? "Show less" : "Show more"}
                      </button>
                    )}
                  </>
                ) : (
                  <p className="mt-2 text-sm text-grayColor1">No description yet.</p>
                )}
              </section>

              {/* Details and contact */}
              <section className="grid gap-5 sm:grid-cols-2">
                <div>
                  <h4 className="text-sm font-semibold text-headerColor">Listing details</h4>
                  <dl className="mt-2 divide-y divide-borderColor/60 rounded-xl border border-borderColor/70 text-sm">
                    {[
                      ["Network", networkLabel],
                      ["Industry", label(product.industry_type)],
                      ["Section", product.section_name],
                      ["Category", product.category_name],
                    ].map(([name, value]) => (
                      <div key={name} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <dt className="shrink-0 text-grayColor1">{name}</dt>
                        <dd className="min-w-0 truncate text-right font-medium text-headerColor" title={value || ""}>
                          {value || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-headerColor">Point of contact</h4>
                  <dl className="mt-2 divide-y divide-borderColor/60 rounded-xl border border-borderColor/70 text-sm">
                    {[
                      ["Name", product.poc_name],
                      ["Email", product.poc_email],
                      ["Phone", product.poc_phone],
                    ].map(([name, value]) => (
                      <div key={name} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <dt className="shrink-0 text-grayColor1">{name}</dt>
                        <dd className="min-w-0 truncate text-right font-medium text-headerColor" title={value || ""}>
                          {value || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>

              {tags.length > 0 && (
                <section>
                  <h4 className="text-sm font-semibold text-headerColor">Tags</h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="rounded-md border border-borderColor/70 bg-white px-2 py-0.5 text-xs text-descriptionColor"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </RootDialog>
  );
}
