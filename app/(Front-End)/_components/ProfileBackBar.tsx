"use client";

import { useGetCompanyQuery } from "@/feature/slice/companySlice";
import { useGetProfileByIdQuery } from "@/feature/slice/user/userSlice";
import { usePathname } from "next/navigation";
import Breadcrumb from "./Breadcrumb";

/**
 * "‹ Back  Home » <name>" above a company page or a member's profile.
 * These pages open from jobs, posts, notifications, messages and more, so Back returns
 * to wherever the member came from (Home when the link was opened directly).
 * The name comes from the same cached query the page itself uses.
 */
export default function ProfileBackBar({
  kind,
  id,
  className = "",
}: {
  kind: "company" | "member";
  id: string;
  className?: string;
}) {
  const pathname = usePathname();
  const { data: company } = useGetCompanyQuery(id, {
    skip: kind !== "company" || !id,
  });
  const { data: member } = useGetProfileByIdQuery(id, {
    skip: kind !== "member" || !id,
  });

  const name =
    kind === "company"
      ? company?.data?.name
      : [member?.data?.first_name, member?.data?.last_name]
          .filter(Boolean)
          .join(" ");

  const items = [{ label: "Home", href: "/mu/home" }];
  if (name) items.push({ label: name, href: pathname });

  return <Breadcrumb items={items} className={className} />;
}
