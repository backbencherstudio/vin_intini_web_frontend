"use client";

import RootDialog from "@/components/reusable/RootDialog";
import { cn } from "@/lib/utils";
import {
  RotateCcw,
  RotateCw,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

export type ImageBgOption = "transparent" | "#ffffff" | "#f3f4f6" | "#0f172a";

interface ImageManipulatorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageSrc: string | null;
  mode: "logo" | "cover";
  title?: string;
  apertureShape?: "circle" | "rounded";
  fileName?: string;
  onReplaceFile?: (file: File) => void;
  onApply: (result: {
    file: File;
    previewUrl: string;
  }) => void | Promise<void>;
}

const STAGE_CONFIG = {
  logo: {
    stageW: 576,
    stageH: 300,
    apW: 220,
    apH: 220,
    outW: 512,
    outH: 512,
  },
  cover: {
    stageW: 576,
    stageH: 280,
    apW: 480,
    apH: 160,
    outW: 1500,
    outH: 500,
  },
} as const;

const BG_OPTIONS: { value: ImageBgOption; label: string; logoOnly?: boolean }[] =
  [
    { value: "transparent", label: "Transparent", logoOnly: true },
    { value: "#ffffff", label: "White" },
    { value: "#f3f4f6", label: "Light" },
    { value: "#0f172a", label: "Dark" },
  ];

function traceAperturePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: "logo" | "cover",
  apertureShape: "circle" | "rounded" = "circle",
) {
  if (mode === "cover") {
    ctx.rect(x, y, w, h);
    return;
  }
  if (apertureShape === "rounded") {
    const r = Math.round(Math.min(w, h) * 0.14);
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
}

function drawTransformedLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  centerX: number,
  centerY: number,
  scaleFactor: number,
  offsetX: number,
  offsetY: number,
  totalDeg: number,
) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(centerX + offsetX, centerY + offsetY);
  ctx.rotate((totalDeg * Math.PI) / 180);
  const drawW = img.naturalWidth * scaleFactor;
  const drawH = img.naturalHeight * scaleFactor;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function getMinCoverScale(
  img: HTMLImageElement,
  apW: number,
  apH: number,
  totalDeg: number,
): number {
  const rad = (totalDeg * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  const needW = (apW * absCos + apH * absSin + 1) / img.naturalWidth;
  const needH = (apW * absSin + apH * absCos + 1) / img.naturalHeight;
  return Math.max(needW, needH);
}

function clampOffsetToAperture(
  next: { x: number; y: number },
  img: HTMLImageElement,
  scaleFactor: number,
  apW: number,
  apH: number,
  totalDeg: number,
): { x: number; y: number } {
  const rad = (totalDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const absCos = Math.abs(cos);
  const absSin = Math.abs(sin);

  const halfImgW = (img.naturalWidth * scaleFactor) / 2;
  const halfImgH = (img.naturalHeight * scaleFactor) / 2;
  const halfProjW = (apW * absCos + apH * absSin) / 2;
  const halfProjH = (apW * absSin + apH * absCos) / 2;

  const maxU = Math.max(0, halfImgW - halfProjW);
  const maxV = Math.max(0, halfImgH - halfProjH);

  const u = next.x * cos + next.y * sin;
  const v = -next.x * sin + next.y * cos;

  const clampedU = Math.min(maxU, Math.max(-maxU, u));
  const clampedV = Math.min(maxV, Math.max(-maxV, v));

  return {
    x: clampedU * cos - clampedV * sin,
    y: clampedU * sin + clampedV * cos,
  };
}

function ImageManipulatorContent({
  onOpenChange,
  imageSrc,
  mode,
  title,
  apertureShape = "circle",
  fileName,
  onReplaceFile,
  onApply,
}: Omit<ImageManipulatorDialogProps, "open">) {
  const cfg = STAGE_CONFIG[mode];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const [imgReady, setImgReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [minScale, setMinScale] = useState(0.2);
  const [maxScale, setMaxScale] = useState(4);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [straighten, setStraighten] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [bgColor, setBgColor] = useState<ImageBgOption>(
    mode === "logo" ? "#ffffff" : "#0f172a",
  );
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!imageSrc) {
      loadedImageRef.current = null;
      return;
    }

    let cancelled = false;
    const img = new window.Image();
    const isLocalObjectUrl =
      imageSrc.startsWith("blob:") || imageSrc.startsWith("data:");
    let resolvedSrc = imageSrc;

    if (!isLocalObjectUrl && typeof window !== "undefined") {
      try {
        const parsed = new URL(imageSrc, window.location.origin);
        if (parsed.origin !== window.location.origin) {
          resolvedSrc = `/api/media-proxy?url=${encodeURIComponent(parsed.toString())}`;
        }
      } catch {
        resolvedSrc = imageSrc;
      }
    }

    if (!isLocalObjectUrl) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      if (cancelled) return;
      loadedImageRef.current = img;
      const baseCover = getMinCoverScale(img, cfg.apW, cfg.apH, 0);
      setMinScale(baseCover);
      setMaxScale(baseCover * 4);
      setScale(baseCover);
      setOffset({ x: 0, y: 0 });
      setRotation(0);
      setStraighten(0);
      setLoadError(null);
      setImgReady(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      setImgReady(false);
      setLoadError(
        "Unable to load this image for editing. Please choose a new image file from your device.",
      );
    };
    img.src = resolvedSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc, cfg.apH, cfg.apW]);

  // Render full LinkedIn-style dark stage + bright crop cutout + rule-of-thirds guides
  useEffect(() => {
    const canvas = stageCanvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || !imgReady) return;

    const dpr =
      typeof window !== "undefined"
        ? Math.min(window.devicePixelRatio || 1, 2)
        : 1;
    canvas.width = cfg.stageW * dpr;
    canvas.height = cfg.stageH * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Dark LinkedIn stage backdrop
    ctx.fillStyle = "#1b1f23";
    ctx.fillRect(0, 0, cfg.stageW, cfg.stageH);

    const apX = (cfg.stageW - cfg.apW) / 2;
    const apY = (cfg.stageH - cfg.apH) / 2;
    const totalDeg = rotation + straighten;

    // 2. Optional background fill inside cutout aperture (for fit/transparent logos)
    if (bgColor !== "transparent") {
      ctx.save();
      ctx.beginPath();
      traceAperturePath(ctx, apX, apY, cfg.apW, cfg.apH, mode, apertureShape);
      ctx.clip();
      ctx.fillStyle = bgColor;
      ctx.fillRect(apX, apY, cfg.apW, cfg.apH);
      ctx.restore();
    }

    // 3. Draw full image across entire stage so surrounding context stays visible
    drawTransformedLayer(
      ctx,
      img,
      cfg.stageW / 2,
      cfg.stageH / 2,
      scale,
      offset.x,
      offset.y,
      totalDeg,
    );

    // 4. Dim everything OUTSIDE the crop aperture using even-odd cutout mask
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, cfg.stageW, cfg.stageH);
    traceAperturePath(ctx, apX, apY, cfg.apW, cfg.apH, mode, apertureShape);
    ctx.fillStyle = "rgba(15, 20, 25, 0.62)";
    ctx.fill("evenodd");
    ctx.restore();

    // 5. Rule-of-thirds grid inside aperture while dragging (or subtly on cover)
    if (isDragging || mode === "cover") {
      ctx.save();
      ctx.beginPath();
      traceAperturePath(ctx, apX, apY, cfg.apW, cfg.apH, mode, apertureShape);
      ctx.clip();
      ctx.strokeStyle = isDragging
        ? "rgba(255, 255, 255, 0.45)"
        : "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 2; i++) {
        const vx = apX + (cfg.apW * i) / 3;
        const hy = apY + (cfg.apH * i) / 3;
        ctx.beginPath();
        ctx.moveTo(vx, apY);
        ctx.lineTo(vx, apY + cfg.apH);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(apX, hy);
        ctx.lineTo(apX + cfg.apW, hy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Crisp white aperture border + LinkedIn corner L-handles
    ctx.save();
    ctx.beginPath();
    traceAperturePath(ctx, apX, apY, cfg.apW, cfg.apH, mode, apertureShape);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (mode === "cover") {
      const cornerLen = 14;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      const corners: [number, number, number, number][] = [
        [apX, apY, 1, 1],
        [apX + cfg.apW, apY, -1, 1],
        [apX, apY + cfg.apH, 1, -1],
        [apX + cfg.apW, apY + cfg.apH, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cornerLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cornerLen, cy);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.restore();
  }, [
    imgReady,
    cfg.stageW,
    cfg.stageH,
    cfg.apW,
    cfg.apH,
    mode,
    apertureShape,
    scale,
    offset,
    rotation,
    straighten,
    bgColor,
    isDragging,
  ]);

  const applyScaleAndClamp = (nextScale: number) => {
    const img = loadedImageRef.current;
    if (!img) return;
    const totalDeg = rotation + straighten;
    const requiredMin = getMinCoverScale(img, cfg.apW, cfg.apH, totalDeg);
    const nextMax = Math.max(maxScale, requiredMin * 4);
    const clampedScale = Math.min(nextMax, Math.max(requiredMin, nextScale));
    setMinScale(requiredMin);
    setMaxScale(nextMax);
    setScale(clampedScale);
    setOffset((prev) =>
      clampOffsetToAperture(
        prev,
        img,
        clampedScale,
        cfg.apW,
        cfg.apH,
        totalDeg,
      ),
    );
  };

  const applyAngleAndClamp = (nextRotation: number, nextStraighten: number) => {
    const img = loadedImageRef.current;
    setRotation(nextRotation);
    setStraighten(nextStraighten);
    if (!img) return;
    const totalDeg = nextRotation + nextStraighten;
    const requiredMin = getMinCoverScale(img, cfg.apW, cfg.apH, totalDeg);
    const nextMax = Math.max(requiredMin * 4, getMinCoverScale(img, cfg.apW, cfg.apH, 0) * 4);
    const nextScale = Math.max(scale, requiredMin);
    setMinScale(requiredMin);
    setMaxScale(nextMax);
    setScale(nextScale);
    setOffset((prev) =>
      clampOffsetToAperture(prev, img, nextScale, cfg.apW, cfg.apH, totalDeg),
    );
  };

  const handleReset = () => {
    const img = loadedImageRef.current;
    if (!img) return;
    const baseCover = getMinCoverScale(img, cfg.apW, cfg.apH, 0);
    setRotation(0);
    setStraighten(0);
    setMinScale(baseCover);
    setMaxScale(baseCover * 4);
    setScale(baseCover);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imgReady) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStartRef.current;
    const canvas = stageCanvasRef.current;
    const img = loadedImageRef.current;
    if (!drag || !canvas || !img) return;
    const rect = canvas.getBoundingClientRect();
    const cssToStage = rect.width > 0 ? cfg.stageW / rect.width : 1;
    const rawNext = {
      x: drag.startOffsetX + (e.clientX - drag.pointerX) * cssToStage,
      y: drag.startOffsetY + (e.clientY - drag.pointerY) * cssToStage,
    };
    setOffset(
      clampOffsetToAperture(
        rawNext,
        img,
        scale,
        cfg.apW,
        cfg.apH,
        rotation + straighten,
      ),
    );
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!imgReady) return;
    e.preventDefault();
    const step = (maxScale - minScale) * 0.05;
    applyScaleAndClamp(scale + (e.deltaY < 0 ? step : -step));
  };

  const handleApply = async () => {
    const img = loadedImageRef.current;
    if (!img || isExporting) return;

    setIsExporting(true);
    try {
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = cfg.outW;
      exportCanvas.height = cfg.outH;
      const ctx = exportCanvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      if (bgColor !== "transparent") {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, cfg.outW, cfg.outH);
      }

      const exportRatio = cfg.outW / cfg.apW;
      drawTransformedLayer(
        ctx,
        img,
        cfg.outW / 2,
        cfg.outH / 2,
        scale * exportRatio,
        offset.x * exportRatio,
        offset.y * exportRatio,
        rotation + straighten,
      );

      const mimeType =
        mode === "logo" || bgColor === "transparent"
          ? "image/png"
          : "image/jpeg";
      const ext = mimeType === "image/png" ? "png" : "jpg";
      const baseName = (fileName || mode).replace(/\.[^/.]+$/, "");

      const blob = await new Promise<Blob | null>((resolve) =>
        exportCanvas.toBlob(resolve, mimeType, 0.92),
      );
      if (!blob) throw new Error("Failed to export image");

      const exportedFile = new File([blob], `${baseName}-edited.${ext}`, {
        type: mimeType,
      });
      const previewUrl = URL.createObjectURL(exportedFile);

      try {
        await onApply({
          file: exportedFile,
          previewUrl,
        });
        onOpenChange(false);
      } catch {
        // Caller handles persistence errors (e.g., toast notification)
      }
    } catch {
      setLoadError(
        "Browser security blocked editing this remote image directly. Please upload a fresh file from your device.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const zoomPercent =
    maxScale > minScale
      ? Math.round(((scale - minScale) / (maxScale - minScale)) * 100)
      : 50;

  return (
    <div className="bg-white overflow-hidden">
      {/* Header */}
      <div className="px-5 sm:px-6 pt-5 pb-3.5 border-b border-borderColor pr-10">
        <h3 className="text-lg font-semibold text-headerColor">
          {title || (mode === "logo" ? "Edit Company Logo" : "Edit Cover Photo")}
        </h3>
        <p className="text-xs text-descriptionColor mt-0.5">
          Drag to reposition, scroll or use sliders to zoom and straighten.
        </p>
      </div>

      {/* LinkedIn Dark Interactive Crop Stage */}
      <div className="bg-[#1b1f23] flex items-center justify-center relative min-h-[240px]">
        {loadError ? (
          <div className="py-12 px-6 text-center text-xs sm:text-sm text-red-300 max-w-sm">
            {loadError}
          </div>
        ) : (
          <div className="relative w-full flex items-center justify-center">
            <canvas
              ref={stageCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className="block w-full h-auto cursor-grab active:cursor-grabbing touch-none select-none"
              style={{
                maxWidth: `${cfg.stageW}px`,
                aspectRatio: `${cfg.stageW} / ${cfg.stageH}`,
              }}
            />
            {!imgReady && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-white/75">
                Loading image...
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls Panel (Zoom, Straighten, Background) */}
      <div className="p-5 sm:px-6 space-y-4 bg-white">
        {/* Zoom & Straighten Sliders (LinkedIn Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-headerColor">Zoom</span>
              <span className="text-descriptionColor">{zoomPercent}%</span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  applyScaleAndClamp(scale - (maxScale - minScale) * 0.08)
                }
                aria-label="Zoom out"
                className="p-1 rounded-md text-descriptionColor hover:text-headerColor hover:bg-gray-100 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={minScale}
                max={maxScale}
                step={0.005}
                value={scale}
                onChange={(e) => applyScaleAndClamp(Number(e.target.value))}
                className="w-full accent-[#04a1b7] cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  applyScaleAndClamp(scale + (maxScale - minScale) * 0.08)
                }
                aria-label="Zoom in"
                className="p-1 rounded-md text-descriptionColor hover:text-headerColor hover:bg-gray-100 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-headerColor">Straighten</span>
              <span className="text-descriptionColor">{straighten}°</span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  applyAngleAndClamp((rotation - 90) % 360, straighten)
                }
                title="Rotate 90° left"
                aria-label="Rotate 90° left"
                className="p-1 rounded-md text-descriptionColor hover:text-headerColor hover:bg-gray-100 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={straighten}
                onChange={(e) =>
                  applyAngleAndClamp(rotation, Number(e.target.value))
                }
                className="w-full accent-[#04a1b7] cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  applyAngleAndClamp((rotation + 90) % 360, straighten)
                }
                title="Rotate 90° right"
                aria-label="Rotate 90° right"
                className="p-1 rounded-md text-descriptionColor hover:text-headerColor hover:bg-gray-100 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Reset & Logo Background Fill */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-full border border-borderColor px-3.5 py-1 text-xs font-medium text-descriptionColor hover:text-headerColor hover:bg-gray-50 cursor-pointer"
          >
            Reset
          </button>

          {mode === "logo" && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-gray-500 mr-1">
                BG:
              </span>
              {BG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.label}
                  onClick={() => setBgColor(opt.value)}
                  className={cn(
                    "w-6 h-6 rounded-full border transition cursor-pointer",
                    bgColor === opt.value
                      ? "ring-2 ring-primaryColor ring-offset-1 border-primaryColor"
                      : "border-gray-300",
                  )}
                  style={
                    opt.value === "transparent"
                      ? {
                          backgroundImage:
                            "linear-gradient(45deg, #d1d5db 25%, transparent 25%), linear-gradient(-45deg, #d1d5db 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d1d5db 75%), linear-gradient(-45deg, transparent 75%, #d1d5db 75%)",
                          backgroundSize: "8px 8px",
                        }
                      : { backgroundColor: opt.value }
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-borderColor pt-4">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (
                  ![
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                    "image/jpg",
                  ].includes(file.type)
                ) {
                  toast.error("Please select a JPG, PNG, or WEBP image");
                  return;
                }
                onReplaceFile?.(file);
              }}
            />
            {onReplaceFile && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-borderColor px-4 py-2 text-xs sm:text-sm font-semibold text-headerColor hover:bg-gray-50 transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Change photo
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-full border border-borderColor px-4 py-2 text-xs sm:text-sm font-semibold text-headerColor hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!imgReady || isExporting || Boolean(loadError)}
              onClick={() => void handleApply()}
              className="rounded-full bg-primaryColor hover:bg-primaryColor/90 px-5 py-2 text-xs sm:text-sm font-semibold text-white transition disabled:opacity-50 cursor-pointer"
            >
              {isExporting ? "Applying..." : "Apply"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ImageManipulatorDialog(
  props: ImageManipulatorDialogProps,
) {
  return (
    <RootDialog
      open={props.open}
      setOpen={props.onOpenChange}
      className="max-w-xl! rounded-2xl! overflow-hidden"
      ariaLabel={
        props.title ||
        (props.mode === "logo" ? "Edit Company Logo" : "Edit Cover Photo")
      }
    >
      {props.open && (
        <ImageManipulatorContent
          key={`${props.mode}-${props.apertureShape || "circle"}-${props.imageSrc || "empty"}`}
          onOpenChange={props.onOpenChange}
          imageSrc={props.imageSrc}
          mode={props.mode}
          title={props.title}
          apertureShape={props.apertureShape}
          fileName={props.fileName}
          onReplaceFile={props.onReplaceFile}
          onApply={props.onApply}
        />
      )}
    </RootDialog>
  );
}
