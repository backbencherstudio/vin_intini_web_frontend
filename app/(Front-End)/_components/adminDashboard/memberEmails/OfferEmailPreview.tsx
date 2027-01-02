"use client";

import {
  usePreviewOfferEmailMutation,
  type OfferEmailPayload,
} from "@/feature/slice/admin/settings/memberEmailApi";
import { cn } from "@/lib/utils";
import { AlertTriangle, Loader2, Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import EmailFrame from "./EmailFrame";

type Draft = Required<Omit<OfferEmailPayload, "test">>;

const DEVICES = {
  desktop: { label: "Desktop", icon: Monitor, width: "100%" },
  phone: { label: "Phone", icon: Smartphone, width: "375px" },
} as const;

/**
 * The offer email exactly as members will receive it: the server renders it from the
 * same template as the real send, a moment after the admin stops typing. Nothing is sent.
 */
export default function OfferEmailPreview({ draft }: { draft: Draft }) {
  const [previewOffer] = usePreviewOfferEmailMutation();
  const [preview, setPreview] = useState<{
    subject: string;
    html: string;
    buttonUrlInvalid: boolean;
  } | null>(null);
  const [settledDraft, setSettledDraft] = useState<Draft | null>(null);
  const [failed, setFailed] = useState(false);
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const latestRequest = useRef(0);

  useEffect(() => {
    const request = ++latestRequest.current;

    const timer = setTimeout(async () => {
      try {
        const result = await previewOffer(draft).unwrap();
        if (request !== latestRequest.current) return;
        setPreview({
          subject: result.data.subject,
          html: result.data.html,
          buttonUrlInvalid: result.data.button_url_invalid,
        });
        setFailed(false);
      } catch {
        if (request === latestRequest.current) setFailed(true);
      } finally {
        if (request === latestRequest.current) setSettledDraft(draft);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [draft, previewOffer]);

  const loading = settledDraft !== draft;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-headerColor">
            Live preview
          </h3>
          {loading && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />
          )}
        </div>
        <div className="flex rounded-md border border-gray-200 p-0.5">
          {(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map((key) => {
            const { label, icon: Icon } = DEVICES[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setDevice(key)}
                aria-pressed={device === key}
                className={cn(
                  "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  device === key
                    ? "bg-primaryColor text-white"
                    : "text-gray-600 hover:bg-gray-100",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1 border-b border-gray-100 bg-gray-50 px-4 py-3 text-sm">
        <p className="text-gray-500">
          <span className="inline-block w-16">From</span>
          <span className="font-medium text-headerColor">Mind Unite</span>
        </p>
        <p className="text-gray-500">
          <span className="inline-block w-16">Subject</span>
          <span
            className={cn(
              "font-medium",
              preview?.subject ? "text-headerColor" : "italic text-gray-400",
            )}
          >
            {preview?.subject || "No subject yet"}
          </span>
        </p>
      </div>

      {preview?.buttonUrlInvalid && (
        <p className="flex items-center gap-2 border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          The button is hidden until its link is a full address starting with
          https://
        </p>
      )}

      <div className="bg-[#f4f7fa] p-3">
        {failed && !preview ? (
          <p className="py-16 text-center text-sm text-gray-500">
            The preview could not be loaded. Keep typing to try again.
          </p>
        ) : preview ? (
          <EmailFrame html={preview.html} width={DEVICES[device].width} />
        ) : (
          <div className="mx-auto h-[480px] max-w-full animate-pulse rounded-md bg-white" />
        )}
      </div>
    </div>
  );
}
