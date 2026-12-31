"use client";

import Pagination from "@/components/reusable/Pagination";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

/** Products per page. Multiples of 12, so the 2- and 3-column grids end on a full row. */
export const PRODUCT_PAGE_SIZES = [12, 24, 48, 96];

/** Rows per page for single-column lists (publications), as on the Academia pages. */
export const LIST_PAGE_SIZES = [10, 25, 50, 100];

/**
 * Page and page size of a product list, kept in the URL (`?page=&per_page=`),
 * so Back from a product returns to the same page and a link can be shared.
 * A new search or filter starts again at page 1.
 */
export function useProductPaging(
  resetKey = "",
  sizes: number[] = PRODUCT_PAGE_SIZES,
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
  const sizeParam = Number(searchParams.get("per_page"));
  const perPage = sizes.includes(sizeParam) ? sizeParam : sizes[0];

  const go = useCallback(
    (next: { page?: number; perPage?: number }, replace = false) => {
      const params = new URLSearchParams(searchParams.toString());
      const nextPage = next.page ?? page;
      const nextSize = next.perPage ?? perPage;
      if (nextPage > 1) params.set("page", String(nextPage));
      else params.delete("page");
      if (nextSize !== sizes[0])
        params.set("per_page", String(nextSize));
      else params.delete("per_page");
      const query = params.toString();
      const url = `${pathname}${query ? `?${query}` : ""}`;
      if (replace) router.replace(url, { scroll: false });
      else router.push(url);
    },
    [page, perPage, pathname, router, searchParams, sizes],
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
  /** Page sizes offered; the same list given to useProductPaging. */
  sizes?: number[];
  /** What is counted: "product" gives "1 product" / "12 products". */
  noun?: string;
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
  sizes = PRODUCT_PAGE_SIZES,
  noun = "product",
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
        {total === 1 ? noun : `${noun}s`}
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
          {/* A non-modal menu instead of <Select>: Radix Select locks page
              scrolling while it is open, this one lets the page scroll. */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label={`${noun[0].toUpperCase()}${noun.slice(1)}s per page`}
              className="flex h-10 min-w-20 cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-white px-3 text-sm shadow-xs outline-none focus-visible:border-[#A5A5AB]"
            >
              {perPage}
              <ChevronDown className="size-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-32">
              {sizes.map((size) => (
                <DropdownMenuItem
                  key={size}
                  onSelect={() => onPerPageChange(size)}
                  className="cursor-pointer justify-between"
                >
                  {size}
                  {size === perPage && <Check className="size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
