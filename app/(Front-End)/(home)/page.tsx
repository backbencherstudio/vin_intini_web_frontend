import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Features from "./_components/Features";
import GetApp from "./_components/GetApp";
import Hero from "./_components/Hero";
import HowWeWork from "./_components/HowWeWork";
import OurImpact from "./_components/OurImpact";
import PricingPlans, { type PublicPlan } from "./_components/PricingPlans";
import MeetTheTeam from "../_components/mainPage/aboutUs/MeetTheTeam";
import Testimonies from "../_components/mainPage/aboutUs/Testimonies";

function parseJwt(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/** The plans visitors can buy on the website; none (or an API error) leaves the section out. */
async function getPublicPlans(): Promise<PublicPlan[]> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/public/plans`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data?.plans) ? json.data.plans : [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;
  if (token) {
    const payload = parseJwt(token);
    if (payload && (!payload.exp || payload.exp * 1000 > Date.now())) {
      const role = payload.role || "user";
      if (role === "admin" || role === "super-admin") {
        redirect("/dashboard");
      }
      redirect("/mu/home");
    }
  }

  const plans = await getPublicPlans();

  return (
    <div className="w-full h-full">
      <Hero exploreHref={plans.length > 0 ? "#pricing" : "#features"} />
      <Features />
      <HowWeWork />
      <MeetTheTeam highlightFeatured />
      <Testimonies />
      {plans.length > 0 && <PricingPlans plans={plans} />}
      {/* <Opportunities /> */}
      <OurImpact />
      <GetApp />
    </div>
  );
}

