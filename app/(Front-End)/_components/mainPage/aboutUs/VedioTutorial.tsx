"use client";

import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useGetAboutUsQuery } from "@/feature/slice/aboutUs/aboutUs";

/** A tutorial video as the public About Us API sends it (Admin → Content Pages → Key Features). */
type TutorialVideo = {
  title: string;
  source: "url" | "file" | string;
  url: string | null;
  file_url: string | null;
  thumbnail_url: string | null;
};

const YOUTUBE_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/))([\w-]{11})/;

function youtubeId(url: string | null): string | null {
  return url?.match(YOUTUBE_ID)?.[1] ?? null;
}

/**
 * Admins paste ordinary watch or share links, which YouTube refuses to show in an iframe.
 * enablejsapi lets the page pause the video when it is scrolled out of view.
 */
function embedUrl(url: string): string {
  const id = youtubeId(url);
  if (id) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&enablejsapi=1`;
  return `${url}${url.includes("?") ? "&" : "?"}autoplay=1`;
}

/** Share of the player that must stay on screen for it to keep playing. */
const PAUSE_BELOW_VISIBLE = 0.25;

function isFileVideo(video: TutorialVideo): boolean {
  return video.source === "file" && Boolean(video.file_url);
}

/** The admin's thumbnail, else YouTube's own, else none (a styled placeholder is shown). */
function thumbnailOf(video: TutorialVideo): string | null {
  if (video.thumbnail_url) return video.thumbnail_url;
  const id = youtubeId(video.url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export default function VideoTutorial() {
  const { data } = useGetAboutUsQuery({});
  const videos: TutorialVideo[] = (data?.data?.videos ?? []).filter(
    (video: TutorialVideo) => (video?.source === "file" ? video.file_url : video?.url),
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  if (videos.length === 0) return null;

  const current = videos[Math.min(selectedIndex, videos.length - 1)];
  const hasPlaylist = videos.length > 1;

  const select = (index: number) => {
    setSelectedIndex(index);
    setPlaying(false);
  };

  return (
    <section
      id="video-tutorial"
      aria-labelledby="video-tutorial-heading"
      className="w-full scroll-mt-24 bg-[#F3F9FC] py-12 sm:py-16 lg:py-24">
      <div className="container">
        <div className="mb-8 text-center sm:mb-10 md:text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primaryColor sm:text-base">
            Key Features
          </p>
          <h2
            id="video-tutorial-heading"
            className="mt-3 text-2xl font-semibold leading-[130%] text-blackColor sm:text-3xl lg:text-4xl xl:text-5xl"
          >
            Video Tutorial
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-light leading-[160%] text-[#404040] md:mx-0 md:text-base xl:text-lg">
            Learn how to make the most of Mind Unite with our step-by-step video guide.
          </p>
        </div>

        <div
          className={
            hasPlaylist
              ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]"
              : "mx-auto max-w-4xl"
          }
        >
          <Player
            key={`${selectedIndex}-${current.file_url ?? current.url}`}
            video={current}
            playing={playing}
            onPlay={() => setPlaying(true)}
          />

          {hasPlaylist && (
            <Playlist videos={videos} selectedIndex={selectedIndex} onSelect={select} />
          )}
        </div>
      </div>
    </section>
  );
}

function Player({
  video,
  playing,
  onPlay,
}: {
  video: TutorialVideo;
  playing: boolean;
  onPlay: () => void;
}) {
  const thumbnail = thumbnailOf(video);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Pause once the player is mostly scrolled out of view; the visitor resumes it themselves.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= PAUSE_BELOW_VISIBLE || document.fullscreenElement) return;
        videoRef.current?.pause();
        frameRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
          "*",
        );
      },
      { threshold: [0, PAUSE_BELOW_VISIBLE] },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={boxRef}
      className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0A0A0A] shadow-sm"
    >
      {isFileVideo(video) ? (
        // Native controls only: an overlay button on top would fight with them.
        <video
          ref={videoRef}
          src={video.file_url ?? undefined}
          poster={thumbnail ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="h-full w-full bg-black object-contain"
        >
          <track kind="captions" />
        </video>
      ) : playing && video.url ? (
        <iframe
          ref={frameRef}
          src={embedUrl(video.url)}
          title={video.title || "Video tutorial"}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={onPlay}
          aria-label={`Play ${video.title || "video"}`}
          className="group absolute inset-0 cursor-pointer focus-visible:outline-none"
        >
          {thumbnail ? (
            <Image
              src={thumbnail}
              alt=""
              fill
              unoptimized
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <span className="absolute inset-0 bg-gradient-to-br from-[#043940] to-[#021311]" />
          )}
          <span className="absolute inset-0 bg-black/25 transition group-hover:bg-black/35" />
          <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primaryColor text-white shadow-lg ring-4 ring-white/30 transition group-hover:scale-110 group-focus-visible:ring-white sm:h-18 sm:w-18">
            <Play className="ml-1 h-6 w-6 fill-white sm:h-8 sm:w-8" />
          </span>
          {video.title && (
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-10 text-left text-sm font-semibold text-white sm:px-6 sm:pb-5 sm:text-lg">
              {video.title}
            </span>
          )}
        </button>
      )}
    </div>
  );
}

function Playlist({
  videos,
  selectedIndex,
  onSelect,
}: {
  videos: TutorialVideo[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  // Below lg the list scrolls sideways; the arrows show only when there is more to see.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const update = () => {
      const horizontal = scroller.scrollWidth > scroller.clientWidth + 1;
      setCanScroll({
        back: horizontal && scroller.scrollLeft > 1,
        forward: horizontal && scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1,
      });
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [videos.length]);

  const scrollBy = (direction: 1 | -1) =>
    scrollerRef.current?.scrollBy({
      left: direction * scrollerRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    // On lg the list sits beside the player and is exactly as tall as it, scrolling inside.
    <div className="relative min-w-0 lg:min-h-0">
      <div className="flex flex-col lg:absolute lg:inset-0">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#1D1F2C]">
            {videos.length} videos
          </p>
          {(canScroll.back || canScroll.forward) && (
            <div className="flex items-center gap-2 lg:hidden">
              <ArrowButton label="Previous videos" disabled={!canScroll.back} onClick={() => scrollBy(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </ArrowButton>
              <ArrowButton label="Next videos" disabled={!canScroll.forward} onClick={() => scrollBy(1)}>
                <ChevronRight className="h-4 w-4" />
              </ArrowButton>
            </div>
          )}
        </div>

        <ul
          ref={scrollerRef}
          className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 lg:mx-0 lg:min-h-0 lg:flex-1 lg:snap-none lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:px-0 lg:pr-1"
        >
          {videos.map((video, index) => {
            const active = index === selectedIndex;
            const thumbnail = thumbnailOf(video);
            return (
              <li key={`${video.file_url ?? video.url}-${index}`} className="w-56 shrink-0 snap-start sm:w-64 lg:w-auto">
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full cursor-pointer flex-col gap-2.5 rounded-xl border p-2 text-left transition lg:flex-row lg:items-center lg:gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/40 ${
                    active
                      ? "border-primaryColor bg-primaryColor/5"
                      : "border-[#E9EDF2] bg-white hover:border-primaryColor/40"
                  }`}
                >
                  <span className="relative block aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-[#0A0A0A] lg:w-32">
                    {thumbnail ? (
                      <Image src={thumbnail} alt="" fill unoptimized sizes="256px" className="object-cover" />
                    ) : (
                      <span className="absolute inset-0 bg-gradient-to-br from-[#043940] to-[#021311]" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-primaryColor">
                        <Play className="ml-0.5 h-4 w-4 fill-primaryColor" />
                      </span>
                    </span>
                  </span>
                  <span className="min-w-0 px-1 lg:px-0">
                    <span className={`block text-xs font-semibold ${active ? "text-primaryColor" : "text-[#777980]"}`}>
                      {active ? "Now playing" : `Video ${index + 1}`}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-sm font-semibold leading-[140%] text-[#1D1F2C]">
                      {video.title || `Tutorial ${index + 1}`}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-primaryColor text-primaryColor transition hover:bg-primaryColor hover:text-white disabled:cursor-not-allowed disabled:border-[#D2D6DC] disabled:text-[#D2D6DC] disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}
