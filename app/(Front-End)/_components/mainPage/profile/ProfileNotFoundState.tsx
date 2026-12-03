"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import { ArrowLeft, Home, UserX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ProfileNotFoundStateProps {
  title?: string;
  description?: string;
}

export default function ProfileNotFoundState({
  title = "User not found",
  description = "The profile you're looking for doesn't exist or is currently unavailable.",
}: ProfileNotFoundStateProps) {
  const router = useRouter();

  return (
    <section className="rounded-xl border border-borderColor bg-white px-6 py-14 text-center shadow-2xs">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-bgLightColor text-primaryColor">
        <UserX className="h-8 w-8" />
      </div>

      <h1 className="mt-5 text-xl font-semibold text-headerColor sm:text-2xl">
        {title}
      </h1>

      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-descriptionColor">
        {description}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className={`${BUTTON_STYLES.borderBtn} inline-flex items-center gap-2`}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go Back</span>
        </button>

        <Link
          href="/mu/home"
          className={`${BUTTON_STYLES.primary} inline-flex items-center gap-2`}
        >
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
      </div>
    </section>
  );
}
