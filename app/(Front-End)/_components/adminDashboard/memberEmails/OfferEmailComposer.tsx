"use client";

import CustomTitleDescription from "@/components/reusable/dashboard/CustomTitleDes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGetOfferAudienceQuery,
  useSendOfferEmailMutation,
  type OfferEmailPayload,
} from "@/feature/slice/admin/settings/memberEmailApi";
import { ArrowLeft, Info, Send, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import OfferEmailPreview from "./OfferEmailPreview";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "react-hot-toast";

const EMPTY: Required<Omit<OfferEmailPayload, "test">> = {
  subject: "",
  heading: "",
  message: "",
  button_label: "",
  button_url: "",
};

const inputClass =
  "h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-headerColor focus:border-primaryColor focus:outline-none";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-headerColor">
        {label}
      </span>
      {children}
      {hint && <span className="block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

/**
 * Admin: an offer or membership news email to members who turned on "Premium features
 * and offers". A live preview shows the email as members will get it; a test goes to
 * the admin first; the real send asks for confirmation.
 */
export type OfferDraft = typeof EMPTY;

export default function OfferEmailComposer({
  initial,
}: {
  /** A past email to start from ("Use as a new draft"). */
  initial?: OfferDraft;
}) {
  const router = useRouter();
  const [form, setForm] = useState<OfferDraft>(initial ?? EMPTY);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState<"test" | "all" | null>(null);
  const { data: audience } = useGetOfferAudienceQuery();
  const [sendOffer] = useSendOfferEmailMutation();

  const recipients = audience?.data?.recipients ?? 0;
  const remainingToday = audience?.data?.remaining_today ?? recipients;
  const sendsToday = Math.min(recipients, remainingToday);
  const draft = useMemo(
    () => ({
      subject: form.subject,
      heading: form.heading,
      message: form.message,
      button_label: form.button_label,
      button_url: form.button_url,
    }),
    [form],
  );
  const isComplete =
    form.subject.trim() !== "" &&
    form.heading.trim() !== "" &&
    form.message.trim() !== "";

  const set =
    (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
      setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const send = async (test: boolean) => {
    setPending(test ? "test" : "all");
    try {
      const result = await sendOffer({
        subject: form.subject.trim(),
        heading: form.heading.trim(),
        message: form.message.trim(),
        button_label: form.button_label.trim() || undefined,
        button_url: form.button_url.trim() || undefined,
        test,
      }).unwrap();
      toast.success(result.message);
      if (!test) {
        setConfirmOpen(false);
        router.push("/dashboard/member-emails");
      }
    } catch (error) {
      const message =
        (error as { data?: { message?: string } })?.data?.message ??
        "The email could not be sent.";
      toast.error(message);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/dashboard/member-emails"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-headerColor"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sent emails
        </Link>
        <CustomTitleDescription
          title="Create new offer"
          description="Write the email, check the live preview, send a test to yourself, then send it to members."
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Only members who turned on{" "}
          <strong>Premium features and offers</strong> (at profile setup, on
          their profile or in Notification Settings) receive this email. Every
          email has a one-click unsubscribe link. Check the live preview as you
          write, then send a test to yourself.
        </p>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <Field
              label="Email subject"
              hint="What members see in their inbox."
            >
              <input
                className={inputClass}
                maxLength={150}
                value={form.subject}
                onChange={set("subject")}
                placeholder="Premium is 20% off this week"
              />
            </Field>
            <Field label="Heading" hint="The large title inside the email.">
              <input
                className={inputClass}
                maxLength={150}
                value={form.heading}
                onChange={set("heading")}
                placeholder="Upgrade to Premium for less"
              />
            </Field>
            <Field label="Message">
              <textarea
                className={`${inputClass} h-auto min-h-40 py-2.5`}
                maxLength={5000}
                value={form.message}
                onChange={set("message")}
                placeholder="Write the message. Line breaks are kept."
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Button text (optional)">
                <input
                  className={inputClass}
                  maxLength={40}
                  value={form.button_label}
                  onChange={set("button_label")}
                  placeholder="See plans"
                />
              </Field>
              <Field
                label="Button link (optional)"
                hint="Must start with https://"
              >
                <input
                  className={inputClass}
                  maxLength={500}
                  value={form.button_url}
                  onChange={set("button_url")}
                  placeholder="https://mindunite.com/mu/subscription"
                />
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
              <div className="flex items-center gap-2.5 text-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primaryColor/10 text-primaryColor">
                  <Users className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="font-medium text-headerColor">
                    Goes to {recipients.toLocaleString()} members
                  </p>
                  {audience?.data && (
                    <p className="text-xs text-gray-500">
                      {remainingToday.toLocaleString()} of{" "}
                      {audience.data.daily_limit.toLocaleString()} bulk emails
                      left today
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!isComplete || pending !== null}
                  onClick={() => send(true)}
                >
                  {pending === "test" ? "Sending..." : "Send a test to me"}
                </Button>
                <Button
                  type="button"
                  disabled={!isComplete || pending !== null || recipients === 0}
                  onClick={() => setConfirmOpen(true)}
                  className="bg-primaryColor text-white hover:bg-primaryColor/90"
                >
                  <Send className="h-4 w-4" />
                  Send to members
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:sticky xl:top-4">
          <OfferEmailPreview draft={draft} />
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send this email to {recipients} members?</DialogTitle>
            <DialogDescription>
              {sendsToday < recipients ? (
                `${sendsToday.toLocaleString()} members get it today and the rest over the next days, because of the daily email limit. It cannot be recalled.`
              ) : (
                <>
                  &ldquo;{form.subject}&rdquo; goes out now and cannot be
                  recalled.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={pending !== null}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => send(false)}
              disabled={pending !== null}
              className="bg-primaryColor text-white hover:bg-primaryColor/90"
            >
              {pending === "all" ? "Sending..." : "Send now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
