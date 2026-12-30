"use client";

import { ChevronLeft, ChevronRight, Play, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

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
  // started: our play button was pressed (iframe / video shown). playback comes from the
  // player itself, so "Now playing" never shows while the video is still loading.
  const [started, setStarted] = useState(false);
  const [playback, setPlayback] = useState<Playback>("idle");
  const onPlaybackChange = useCallback((state: Playback) => setPlayback(state), []);

  if (videos.length === 0) return null;

  const current = videos[Math.min(selectedIndex, videos.length - 1)];
  const hasPlaylist = videos.length > 1;

  const select = (index: number) => {
    setSelectedIndex(index);
    setStarted(false);
    setPlayback("idle");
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
          {/* Player and its title in one card, matching the playlist panel beside it. */}
          <div className="min-w-0 rounded-2xl border border-[#E9EDF2] bg-white p-2 shadow-[0_8px_30px_rgba(4,161,183,0.08)] sm:p-3">
            <Player
              key={`${selectedIndex}-${current.file_url ?? current.url}`}
              video={current}
              started={started}
              onStart={() => setStarted(true)}
              onPlaybackChange={onPlaybackChange}
            />

            {/* The current video's name under the player, as video sites show it. */}
            <div className="px-2 pb-1.5 pt-3.5 sm:px-3 sm:pb-2 sm:pt-4">
              <h3 className="text-lg font-semibold leading-[140%] text-[#1D1F2C] sm:text-xl">
                {current.title || `Tutorial ${selectedIndex + 1}`}
              </h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#5B6B70]">
                {playback === "playing" ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-primaryColor">
                    <Equalizer className="h-3" />
                    Now playing
                  </span>
                ) : (
                  playback !== "idle" && <span className="font-medium text-[#1D1F2C]">{PLAYBACK_LABEL[playback]}</span>
                )}
                {playback !== "idle" && hasPlaylist && <span aria-hidden="true">·</span>}
                {hasPlaylist && (
                  <span>
                    Video {selectedIndex + 1} of {videos.length}
                  </span>
                )}
              </p>
            </div>
          </div>

          {hasPlaylist && (
            <Playlist
              videos={videos}
              selectedIndex={selectedIndex}
              playback={playback}
              onSelect={select}
            />
          )}
        </div>
      </div>
    </section>
  );
}

/** Where the selected video is: not started yet, or what its player last reported. */
type Playback = "idle" | "playing" | "paused" | "ended";

const PLAYBACK_LABEL: Record<Exclude<Playback, "idle">, string> = {
  playing: "Now playing",
  paused: "Paused",
  ended: "Ended",
};

/**
 * YouTube iframe API player states (sent with enablejsapi=1 once the page says "listening").
 * Buffering (3) and cued (5) keep the last state; unstarted (-1) is handled in Player.
 */
const YT_STATES: Record<number, Playback> = { 0: "ended", 1: "playing", 2: "paused" };
const YT_UNSTARTED = -1;

function Player({
  video,
  started,
  onStart,
  onPlaybackChange,
}: {
  video: TutorialVideo;
  started: boolean;
  onStart: () => void;
  onPlaybackChange: (state: Playback) => void;
}) {
  const thumbnail = thumbnailOf(video);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  // An uploaded video shows our play button again once paused, and a replay button once ended.
  const [stopped, setStopped] = useState<"paused" | "ended" | null>(null);
  const youTubeState = useRef<Playback>("idle");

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

  // A YouTube embed reports play / pause / end to the page, so the playlist shows the real state.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || typeof event.data !== "string") return;
      try {
        const message = JSON.parse(event.data);
        const state =
          message.event === "onStateChange"
            ? message.info
            : message.event === "infoDelivery"
              ? message.info?.playerState
              : undefined;
        if (typeof state !== "number") return;
        // -1 comes while the video loads (ignore it) and when YouTube drops a playing video,
        // which must not keep saying "Now playing".
        const next =
          state === YT_UNSTARTED
            ? youTubeState.current === "playing"
              ? "paused"
              : undefined
            : YT_STATES[state];
        if (!next) return;
        youTubeState.current = next;
        onPlaybackChange(next);
      } catch {
        // Not a YouTube player message.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onPlaybackChange]);

  const listenToYouTube = () =>
    frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");

  return (
    <div
      ref={boxRef}
      className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0A0A0A]"
    >
      {started && isFileVideo(video) ? (
        // After our play button: the browser's own controls, playing at once.
        <video
          ref={videoRef}
          src={video.file_url ?? undefined}
          poster={thumbnail ?? undefined}
          controls
          autoPlay
          playsInline
          preload="metadata"
          onPlay={() => {
            setStopped(null);
            onPlaybackChange("playing");
          }}
          onPause={(event) => {
            // "pause" also fires just before "ended"; "ended" decides the button and label then.
            if (event.currentTarget.ended) return;
            setStopped("paused");
            onPlaybackChange("paused");
          }}
          onEnded={() => {
            setStopped("ended");
            onPlaybackChange("ended");
          }}
          className="h-full w-full bg-black object-contain"
        >
          <track kind="captions" />
        </video>
      ) : started && video.url ? (
        <iframe
          ref={frameRef}
          src={embedUrl(video.url)}
          onLoad={listenToYouTube}
          title={video.title || "Video tutorial"}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={onStart}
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
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          ) : isFileVideo(video) ? (
            // No thumbnail from the admin: the video's own first frame stands in for one.
            <video
              src={`${video.file_url}#t=0.1`}
              preload="metadata"
              muted
              playsInline
              tabIndex={-1}
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <span className="absolute inset-0 bg-gradient-to-br from-[#043940] to-[#021311]" />
          )}
          <span className="absolute inset-0 bg-black/25 transition-colors duration-500 ease-out group-hover:bg-black/35" />
          <PlayBadge className="group-hover:scale-105 group-focus-visible:ring-white" />
        </button>
      )}

      {/* Paused or finished uploaded video: our button in the middle, the browser's controls
          below stay usable. */}
      {started && isFileVideo(video) && stopped && (
        <button
          type="button"
          onClick={() => void videoRef.current?.play()}
          aria-label={stopped === "ended" ? `Replay ${video.title || "video"}` : `Play ${video.title || "video"}`}
          className="group absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-none sm:h-18 sm:w-18"
        >
          <PlayBadge
            icon={stopped === "ended" ? "replay" : "play"}
            className="group-hover:scale-105 group-focus-visible:ring-white"
          />
        </button>
      )}


      {/* A hairline inside the frame, so a light video still shows where the player ends. It
          lets every click through to the player. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/10"
      />
    </div>
  );
}

/** The round brand play button shown on the player (also as replay once a video ended). */
function PlayBadge({ icon = "play", className = "" }: { icon?: "play" | "replay"; className?: string }) {
  return (
    <span
      className={`absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primaryColor text-white shadow-[0_6px_24px_rgba(0,0,0,0.35)] ring-4 ring-white/40 transition-transform duration-500 ease-out sm:h-18 sm:w-18 ${className}`}
    >
      {icon === "replay" ? (
        <RotateCcw className="h-6 w-6 sm:h-8 sm:w-8" />
      ) : (
        <Play className="ml-1 h-6 w-6 fill-white sm:h-8 sm:w-8" />
      )}
    </span>
  );
}

function Playlist({
  videos,
  selectedIndex,
  playback,
  onSelect,
}: {
  videos: TutorialVideo[];
  selectedIndex: number;
  playback: Playback;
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

  // Keep the chosen video in view inside the list (sideways below lg, down on lg) without
  // moving the page itself, as scrollIntoView would.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const item = scroller?.children[selectedIndex] as HTMLElement | undefined;
    if (!scroller || !item) return;
    if (scroller.scrollWidth > scroller.clientWidth + 1) {
      const hidden =
        item.offsetLeft < scroller.scrollLeft ||
        item.offsetLeft + item.offsetWidth > scroller.scrollLeft + scroller.clientWidth;
      if (hidden) scroller.scrollTo({ left: item.offsetLeft - 12, behavior: "smooth" });
    } else if (scroller.scrollHeight > scroller.clientHeight + 1) {
      const hidden =
        item.offsetTop < scroller.scrollTop ||
        item.offsetTop + item.offsetHeight > scroller.scrollTop + scroller.clientHeight;
      if (hidden) scroller.scrollTo({ top: item.offsetTop - 8, behavior: "smooth" });
    }
  }, [selectedIndex]);

  const scrollBy = (direction: 1 | -1) =>
    scrollerRef.current?.scrollBy({
      left: direction * scrollerRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    // On lg the panel sits beside the player and is exactly as tall as it, the list scrolling inside.
    <div className="relative min-w-0 lg:min-h-0">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E9EDF2] bg-white shadow-[0_8px_30px_rgba(4,161,183,0.08)] lg:absolute lg:inset-0">
        <div className="flex items-center justify-between gap-3 border-b border-[#E9EDF2] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-base font-semibold text-[#1D1F2C]">Playlist</p>
            <p className="text-xs text-[#5B6B70]">
              Video {selectedIndex + 1} of {videos.length}
            </p>
          </div>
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
          className="scrollbar-hide relative flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-3 p-3 lg:min-h-0 lg:flex-1 lg:snap-none lg:flex-col lg:gap-2.5 lg:overflow-x-visible lg:overflow-y-auto lg:p-3"
        >
          {videos.map((video, index) => {
            const active = index === selectedIndex;
            const nowPlaying = active && playback === "playing";
            const thumbnail = thumbnailOf(video);
            const status = active && playback !== "idle" ? PLAYBACK_LABEL[playback] : `Video ${index + 1}`;
            return (
              <li key={`${video.file_url ?? video.url}-${index}`} className="w-56 shrink-0 snap-start sm:w-64 lg:w-auto">
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-current={active ? "true" : undefined}
                  aria-label={`${status}: ${video.title || `Tutorial ${index + 1}`}`}
                  className={`group relative flex w-full cursor-pointer flex-col gap-2.5 rounded-xl border p-2 text-left transition-[border-color,background-color,box-shadow] duration-300 ease-out lg:flex-row lg:items-center lg:gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/60 ${
                    active
                      ? "border-primaryColor/60 bg-[#F0FAFB] shadow-[0_4px_14px_rgba(4,161,183,0.12)]"
                      : "border-[#E9EDF2] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)] hover:border-primaryColor/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.08)]"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-full bg-primaryColor lg:inset-x-auto lg:inset-y-3 lg:left-0 lg:h-auto lg:w-[3px]"
                    />
                  )}
                  <span className="relative block aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-[#0A0A0A] lg:w-32">
                    {thumbnail ? (
                      <Image
                        src={thumbnail}
                        alt=""
                        fill
                        unoptimized
                        sizes="256px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="absolute inset-0 bg-gradient-to-br from-[#043940] to-[#021311]" />
                    )}
                    {nowPlaying ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <Equalizer className="h-5 text-white" />
                      </span>
                    ) : (
                      <span
                        className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors duration-300 ease-out group-hover:bg-black/35"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-primaryColor shadow transition-colors duration-300 ease-out group-hover:bg-primaryColor group-hover:text-white">
                          <Play className="ml-0.5 h-4 w-4 fill-primaryColor" />
                        </span>
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 px-1 lg:px-0">
                    <span
                      className={`flex items-center gap-1.5 text-xs font-semibold ${
                        active ? "text-primaryColor" : "text-[#5B6B70]"
                      }`}
                    >
                      {nowPlaying && <Equalizer className="h-3 text-primaryColor" />}
                      {status}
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

/** Three bouncing bars, the usual "this is playing" sign. */
function Equalizer({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex items-end gap-[3px] ${className}`}>
      {[0, -0.3, -0.6].map((delay) => (
        <span
          key={delay}
          className="animate-equalizer block h-full w-[3px] rounded-full bg-current"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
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
      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-primaryColor text-primaryColor transition hover:bg-primaryColor hover:text-white disabled:cursor-not-allowed disabled:border-[#D2D2D5] disabled:text-[#C4C4C8] disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}
