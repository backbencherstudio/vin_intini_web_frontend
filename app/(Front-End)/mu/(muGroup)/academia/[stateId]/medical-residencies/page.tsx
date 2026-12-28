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
import { useGetResidenciesQuery } from "@/feature/slice/academia/academiaSlice";
import { Limits } from "@/public/staticData";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect, useState } from "react";
import AcademiHeader from "../_components/AcademiHeader";
import TableLoading from "../grad-undergrad-programs/_components/TableLoading";
import MedResidencyTable from "./_components/MedResidencyTable";

const DEGREE_OPTIONS = [
  { label: "MD-PhD", key: "MD-PhD" },
  { label: "MD", key: "MD" },
  { label: "DO", key: "DO" },
  { label: "Residency", key: "Residency" },
];

export default function Page() {
  const [limit, setLimit] = useState<number>(10);
  const [page, setPage] = useState<number>(1);
  const [searchItem, setSearchItem] = useState<string>("");
  const { stateId } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Chosen degrees, kept in the URL (?degrees=MD,DO) so a refresh or a shared link keeps them.
  const [selectedDegrees, setSelectedDegrees] = useState<string[]>(() => {
    const fromUrl = (searchParams.get("degrees") ?? "").split(",");
    return DEGREE_OPTIONS.map((option) => option.key).filter((key) =>
      fromUrl.includes(key),
    );
  });
  const [isAccending, setIsAccending] = useState<boolean>(true);

  const { data, isLoading, isFetching, error } = useGetResidenciesQuery({
    id: stateId,
    limit,
    page,
    searchItem,
    degree:
      selectedDegrees.length > 0
        ? encodeURIComponent(selectedDegrees.join(","))
        : undefined,
    sort: isAccending ? "asc" : "desc",
  });

  const handleSearch = (query: string) => {
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set("search", query);
    setSearchItem(query);
   
  };

  const handleDegreesChange = (values: string[]) => {
    // Keep the options' order, so the URL and the request don't depend on the order of ticking.
    const ordered = DEGREE_OPTIONS.map((option) => option.key).filter((key) =>
      values.includes(key),
    );
    setSelectedDegrees(ordered);
    const nextParams = new URLSearchParams(searchParams.toString());
    if (ordered.length > 0) nextParams.set("degrees", ordered.join(","));
    else nextParams.delete("degrees");
    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    setPage(1);
  }, [selectedDegrees, searchItem, limit]);

  return (
    <div className="xl:pl-6 space-y-6">
      <AcademiHeader
        title="Medical Programs and Residencies"
        description="Select a Program and Click Map for Website."
        onSearch={handleSearch}
        searchPlaceHolder="Search Program/Program Type..."
        filterData={DEGREE_OPTIONS}
        selectedValues={selectedDegrees}
        onSelectedValuesChange={handleDegreesChange}
      />
      {isFetching || isLoading ? (
        <TableLoading />
      ) : (
        <MedResidencyTable
          data={data?.data || []}
          filter={isAccending}
          setFilter={setIsAccending}
          currentPage={page}
          limit={limit}
        />
      )}
      <div className="flex items-center gap-4 justify-end">
        <Pagination
          page={page}
          pageSize={limit}
          total={data?.total || 10}
          totalPages={data?.total_page || 1}
          onPageChange={(page) => setPage(page)}
        />
        <div className="mt-5">
          <Select
            value={limit.toString()}
            onValueChange={(value) => {
              setLimit(Number(value));
              setPage(1);
            }}
          >
            <SelectTrigger className="bg-white min-w-20 focus-visible:border-[#A5A5AB] focus-visible:ring-0">
              <SelectValue placeholder="Select limit" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {Limits.map((item) => (
                  <SelectItem key={item} value={item.toString()}>
                    {item}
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
