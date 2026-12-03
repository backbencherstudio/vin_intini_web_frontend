"use client";

import {
  registerMediaPlayback,
  unregisterMediaPlayback,
} from "@/lib/mediaPlayback";
import { Play, Pause, Maximize2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface SmartVideoPlayerProps {
  src: string;
  fileName?: string | null;
  poster?: string;
  onViewFile?: (url: string) => void;
}

export default function SmartVideoPlayer({
  src,
  fileName,
  poster,
  onViewFile,
}: SmartVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState("0:00");
  const [currentTime, setCurrentTime] = useState("0:00");
  const [progress, setProgress] = useState(0);

  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs)) return "0:00";
    const mins = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${mins}:${s < 10 ? "0" : ""}${s}`;
  };

  const pauseVideo = useCallback(() => {
    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => unregisterMediaPlayback(pauseVideo);
  }, [pauseVideo]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      registerMediaPlayback(pauseVideo);
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.error("Video play error:", err));
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(formatTime(video.currentTime));
    if (video.duration) {
      setProgress((video.currentTime / video.duration) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(formatTime(video.duration));
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime("0:00");
  };

  const extBadge = (() => {
    const target = fileName || src;
    const match = target.match(/\.([a-z0-9]+)(?:\?|$)/i);
    return match ? match[1].toUpperCase() : "VIDEO";
  })();

  return (
    <div
      onClick={togglePlay}
      className="group relative w-64 md:w-72 max-w-full aspect-video rounded-xl overflow-hidden bg-black shadow-md cursor-pointer select-none"
    >
      {/* HTML5 Native Lightweight Video */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        className="w-full h-full object-cover"
      />

      {/* Center Play / Pause Floating Button */}
      <div
        className={`absolute inset-0 flex items-center justify-center bg-black/25 transition-opacity duration-200 ${
          isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-100"
        }`}
      >
        <div className="w-11 h-11 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110 active:scale-95">
          {isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5" />
          )}
        </div>
      </div>

      {/* Top Floating Expand Button */}
      <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
        {onViewFile && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pauseVideo();
              onViewFile(src);
            }}
            aria-label="Open video modal"
            title="Expand video"
            className="p-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-black/85 transition-colors cursor-pointer shadow"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Bottom Minimal Progress Bar & Time */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 pt-4 flex flex-col gap-1">
        <div className="flex items-center justify-between text-[10px] font-medium text-white/90 px-0.5">
          <span>{isPlaying ? currentTime : duration}</span>
          <span className="text-white/70">{extBadge}</span>
        </div>

        {/* Custom Slim Progress Track */}
        <div className="h-1 w-full bg-white/30 rounded-full overflow-hidden">
          <div
            style={{ width: `${progress}%` }}
            className="h-full bg-primaryColor transition-all duration-100"
          />
        </div>
      </div>
    </div>
  );
}