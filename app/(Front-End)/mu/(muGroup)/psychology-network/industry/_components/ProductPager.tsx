"use client";

import Pagination from "@/components/reusable/Pagination";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

/** Products per page. Multiples of 12, so the 2- and 3-column grids end on a full row. */
export const PRODUCT_PAGE_SIZES = [12, 24, 48, 96];

/**
 * Page and page size of a product list, kept in the URL (`?page=&per_page=`),
 * so Back from a product returns to the same page and a link can be shared.
 * A new search or filter starts again at page 1.
 */
export function useProductPaging(resetKey = "") {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
  const sizeParam = Number(searchParams.get("per_page"));
  const perPage = PRODUCT_PAGE_SIZES.includes(sizeParam)
    ? sizeParam
    : PRODUCT_PAGE_SIZES[0];

  const go = useCallback(
    (next: { page?: number; perPage?: number }, replace = false) => {
      const params = new URLSearchParams(searchParams.toString());
      const nextPage = next.page ?? page;
      const nextSize = next.perPage ?? perPage;
      if (nextPage > 1) params.set("page", String(nextPage));
      else params.delete("page");
      if (nextSize !== PRODUCT_PAGE_SIZES[0])
        params.set("per_page", String(nextSize));
      else params.delete("per_page");
      const query = params.toString();
      const url = `${pathname}${query ? `?${query}` : ""}`;
      if (replace) router.replace(url, { scroll: false });
      else router.push(url);
    },
    [page, perPage, pathname, router, searchParams],
  );

  // A new search (or category) starts again at page 1.
  const lastKey = useRef(resetKey);
  useEffect(() => {
    if (lastKey.current === resetKey) return;
    lastKey.current = resetKey;
    if (page > 1) go({ page: 1 }, true);
  }, [resetKey, page, go]);

  return {
    page,
    perPage,
    setPage: (p: number) => go({ page: p }),
    setPerPage: (size: number) => go({ page: 1, perPage: size }),
    /** Moves back inside the list when the page asked for no longer exists. */
    clampTo: (lastPage: number) => {
      if (lastPage >= 1 && page > lastPage) go({ page: lastPage }, true);
    },
  };
}

interface ProductPagerProps {
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
  from?: number | null;
  to?: number | null;
  onPageChange: (page: number) => void;
  onPerPageChange: (size: number) => void;
}

/** "Showing 1–12 of 57 products", the page numbers and the page-size select, as on the Academia pages. */
export function ProductPager({
  page,
  perPage,
  total,
  lastPage,
  from,
  to,
  onPageChange,
  onPerPageChange,
}: ProductPagerProps) {
  if (total <= 0) return null;
  const first = from ?? (page - 1) * perPage + 1;
  const last = to ?? Math.min(page * perPage, total);

  return (
    <div className="flex w-full flex-col items-center gap-3 border-t border-[#EDEDF0] pt-2 sm:flex-row sm:justify-between">
      <p className="mt-5 text-sm text-liteDescriptionColor">
        Showing{" "}
        <span className="font-semibold text-headerColor">
          {first}–{last}
        </span>{" "}
        of <span className="font-semibold text-headerColor">{total}</span>{" "}
        {total === 1 ? "product" : "products"}
      </p>
      <div className="flex items-center gap-4">
        <Pagination
          page={page}
          pageSize={perPage}
          total={total}
          totalPages={lastPage}
          onPageChange={onPageChange}
        />
        <div className="mt-5">
          <Select
            value={perPage.toString()}
            onValueChange={(value) => onPerPageChange(Number(value))}
          >
            <SelectTrigger
              aria-label="Products per page"
              className="bg-white min-w-20 focus-visible:border-[#A5A5AB] focus-visible:ring-0"
            >
              <SelectValue placeholder="Per page" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PRODUCT_PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
