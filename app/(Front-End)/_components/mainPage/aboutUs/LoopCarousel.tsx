"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y, Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { SwiperOptions } from "swiper/types";
// @ts-ignore - Swiper CSS imports
import "swiper/css";

/**
 * An endless, auto-playing carousel shared by Meet the Team and Testimonies.
 *
 * Swiper can only loop with more slides than fit on screen, so a short list is repeated
 * internally; the dots still show each item once. With a single item there is nothing to
 * loop, so the controls are left out.
 */
/** Clicks get a quicker transition than autoplay, so the carousel keeps up with fast clicking. */
const MANUAL_SPEED = 400;

export default function LoopCarousel<T>({
  items,
  itemLabel,
  getKey,
  renderItem,
  breakpoints,
  delay = 4000,
}: {
  items: T[];
  /** Singular noun for the controls, e.g. "testimony" or "team member". */
  itemLabel: string;
  getKey: (item: T, index: number) => string;
  renderItem: (item: T) => ReactNode;
  breakpoints: SwiperOptions["breakpoints"];
  delay?: number;
}) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const loops = items.length > 1;
  const MIN_LOOP_SLIDES = 10;
  const slides = loops
    ? Array.from({ length: Math.ceil(MIN_LOOP_SLIDES / items.length) }, () => items).flat()
    : items;
  const syncActive = (instance: SwiperInstance) =>
    setActiveIndex(instance.realIndex % items.length);

  return (
    <div>
      <Swiper
        modules={[Autoplay, A11y]}
        spaceBetween={20}
        slidesPerView={1}
        breakpoints={breakpoints}
        loop={loops}
        // Let a click start a new slide while the previous one is still animating.
        loopPreventsSliding={false}
        speed={800}
        autoplay={
          loops ? { delay, disableOnInteraction: false, pauseOnMouseEnter: true } : false
        }
        a11y={{
          prevSlideMessage: `Previous ${itemLabel}`,
          nextSlideMessage: `Next ${itemLabel}`,
        }}
        onSwiper={(instance) => {
          setSwiper(instance);
          syncActive(instance);
        }}
        onRealIndexChange={syncActive}
        className="!pb-2 [&_.swiper-wrapper]:items-stretch"
      >
        {slides.map((item, index) => (
          <SwiperSlide
            key={`${getKey(item, index % items.length)}-${index}`}
            className="!h-auto"
            // Repeated copies are hidden from screen readers so each item is read once.
            aria-hidden={index >= items.length ? true : undefined}
          >
            {renderItem(item)}
          </SwiperSlide>
        ))}
      </Swiper>

      {loops && (
        <div className="mt-8 flex items-center justify-center gap-4 sm:gap-6">
          <NavButton label={`Previous ${itemLabel}`} onClick={() => swiper?.slidePrev(MANUAL_SPEED)}>
            <ChevronLeft className="h-5 w-5" />
          </NavButton>

          <div className="flex max-w-[60vw] flex-wrap items-center justify-center gap-2">
            {items.map((item, index) => (
              <button
                key={getKey(item, index)}
                type="button"
                aria-label={`Go to ${itemLabel} ${index + 1} of ${items.length}`}
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => swiper?.slideToLoop(index, MANUAL_SPEED)}
                className={`h-2.5 cursor-pointer rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/40 ${
                  index === activeIndex
                    ? "w-7 bg-primaryColor"
                    : "w-2.5 bg-[#D2D6DC] hover:bg-primaryColor/50"
                }`}
              />
            ))}
          </div>

          <NavButton label={`Next ${itemLabel}`} onClick={() => swiper?.slideNext(MANUAL_SPEED)}>
            <ChevronRight className="h-5 w-5" />
          </NavButton>
        </div>
      )}
    </div>
  );
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primaryColor text-primaryColor transition hover:bg-primaryColor hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/40"
    >
      {children}
    </button>
  );
}
