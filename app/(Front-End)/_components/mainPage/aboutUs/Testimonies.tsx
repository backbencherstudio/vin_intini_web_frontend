"use client";

import { Quote, Star } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

import {
  useGetAboutUsQuery,
  type PublicTestimonial,
} from "@/feature/slice/aboutUs/aboutUs";

import { ExpandableText, SectionHeader, getInitials } from "./communityShared";
import LoopCarousel from "./LoopCarousel";

/**
 * Testimonies, managed in Admin → Settings → Content Pages → About Us.
 * The API sends only active testimonies, and none when the section is turned off; then
 * the whole section is left out.
 */
export default function Testimonies({ className = "" }: { className?: string }) {
  const { data } = useGetAboutUsQuery({});
  const testimonials: PublicTestimonial[] = (data?.data?.testimonials ?? []).filter(
    (item: PublicTestimonial) => item?.review?.trim() && item?.name?.trim(),
  );

  if (testimonials.length === 0) return null;

  return (
    <section aria-labelledby="testimonies-heading" className={cn("w-full bg-[#F8FBFF] py-12 sm:py-16 lg:py-24", className)}>
      <div className="container">
        <SectionHeader
          headingId="testimonies-heading"
          title="Testimonials"
          highlight="From Our Community"
          description="What brain health professionals, students, and industry professionals say about Mind Unite."
        />

        <div className="mt-10 sm:mt-12">
          <LoopCarousel
            items={testimonials}
            itemLabel="testimony"
            getKey={(item, index) => `${item.name}-${index}`}
            renderItem={(item) => <TestimonyCard item={item} />}
            breakpoints={{
              768: { slidesPerView: 2, spaceBetween: 24 },
              1280: { slidesPerView: 3, spaceBetween: 24 },
            }}
          />
        </div>
      </div>
    </section>
  );
}

function TestimonyCard({ item }: { item: PublicTestimonial }) {
  const rating = Math.min(5, Math.max(1, Math.round(Number(item.rating) || 5)));
  const subtitle = [item.title, item.location].filter((part) => part?.trim()).join(" · ");

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#E9EDF2] bg-white p-6 shadow-xs transition duration-300 hover:shadow-md sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-1" role="img" aria-label={`Rated ${rating} out of 5`}>
          {Array.from({ length: 5 }, (_, star) => (
            <Star
              key={star}
              aria-hidden="true"
              className={`h-5 w-5 ${star < rating ? "fill-[#F9C80E] text-[#F9C80E]" : "text-[#D2D6DC]"}`}
            />
          ))}
        </div>
        <Quote aria-hidden="true" className="h-8 w-8 shrink-0 fill-primaryColor/10 text-primaryColor/30" />
      </div>

      <blockquote className="mt-4 flex-1">
        <ExpandableText
          text={item.review.trim()}
          clampClassName="line-clamp-6"
          className="text-base font-light italic leading-[170%] text-[#3A3A3A]"
          render={(text) => <>&ldquo;{text}&rdquo;</>}
        />
      </blockquote>

      <footer className="mt-6 flex items-center gap-3.5 border-t border-[#E9EDF2] pt-5">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-primaryColor/10">
          {item.photo_url ? (
            <Image src={item.photo_url} alt={item.name} fill sizes="48px" className="object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center text-sm font-semibold text-primaryColor"
            >
              {getInitials(item.name)}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold leading-[130%] text-[#1D1F2C]" title={item.name}>
            {item.name}
          </p>
          {subtitle && (
            <p className="mt-0.5 line-clamp-2 text-sm leading-[150%] text-[#777980]">{subtitle}</p>
          )}
        </div>
      </footer>
    </article>
  );
}
