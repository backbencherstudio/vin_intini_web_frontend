"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import { Switch } from "@/components/ui/switch";
import {
  NotificationChannelKey,
  NotificationPreferenceCategory,
  NotificationPreferenceChoice,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from "@/feature/slice/notifications/notificationSlice";
import { Info, Lock, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

const CHANNEL_ORDER: NotificationChannelKey[] = ["in_app", "push", "email"];

const CHANNEL_TEXT: Record<
  NotificationChannelKey,
  { label: string; hint: string }
> = {
  in_app: { label: "In-app", hint: "On Mind Unite" },
  push: { label: "Push", hint: "Phone app" },
  email: { label: "Email", hint: "Sign-in email" },
};

/** The member's unsaved choices, keyed "category.channel". */
type Draft = Record<string, boolean>;

const draftKey = (category: string, channel: NotificationChannelKey) =>
  `${category}.${channel}`;

function Bone({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-slate-200/70 ${className}`} />
  );
}

function ChannelSwitch({
  category,
  channel,
  value,
  onChange,
}: {
  category: NotificationPreferenceCategory;
  channel: NotificationChannelKey;
  value: boolean | null;
  onChange: (enabled: boolean) => void;
}) {
  if (value === null) {
    return (
      <span
        className="text-sm text-gray-300"
        title={`${category.label} is not sent by ${CHANNEL_TEXT[channel].label.toLowerCase()}`}
      >
        —
      </span>
    );
  }

  return (
    <Switch
      checked={value}
      onCheckedChange={onChange}
      aria-label={`${category.label}: ${CHANNEL_TEXT[channel].label}`}
      className="cursor-pointer"
    />
  );
}

export default function NotificationSettingsPage() {
  const { data, isLoading, isError, refetch } =
    useGetNotificationPreferencesQuery();
  const [savePreferences] = useUpdateNotificationPreferencesMutation();
  const [draft, setDraft] = useState<Draft>({});
  // Local flag, cleared in finally, so the button never stays on "Saving..."
  // whatever the request's cache bookkeeping does.
  const [isSaving, setIsSaving] = useState(false);

  const categories = useMemo(() => data?.data?.categories ?? [], [data]);
  const editable = categories.filter((category) => !category.locked);
  const essential = categories.filter((category) => category.locked);

  const valueOf = (
    category: NotificationPreferenceCategory,
    channel: NotificationChannelKey,
  ): boolean | null => {
    const saved = category.channels[channel];
    if (saved === null) return null;
    return draft[draftKey(category.key, channel)] ?? saved;
  };

  const changes: NotificationPreferenceChoice[] = editable.flatMap((category) =>
    CHANNEL_ORDER.flatMap((channel) => {
      const saved = category.channels[channel];
      const next = draft[draftKey(category.key, channel)];
      return saved !== null && next !== undefined && next !== saved
        ? [{ category: category.key, channel, enabled: next }]
        : [];
    }),
  );
  const hasUnsavedChanges = changes.length > 0;

  const everyEditableOff = editable.every((category) =>
    CHANNEL_ORDER.every((channel) => valueOf(category, channel) !== true),
  );

  const setChoice = (
    category: string,
    channel: NotificationChannelKey,
    enabled: boolean,
  ) =>
    setDraft((prev) => ({ ...prev, [draftKey(category, channel)]: enabled }));

  /** Sets every channel of every editable category at once; saved with Save Changes. */
  const setAll = (enabled: boolean) => {
    const next: Draft = {};
    editable.forEach((category) =>
      CHANNEL_ORDER.forEach((channel) => {
        if (category.channels[channel] !== null) {
          next[draftKey(category.key, channel)] = enabled;
        }
      }),
    );
    setDraft(next);
  };

  const handleSave = async () => {
    if (!hasUnsavedChanges || isSaving) return;
    setIsSaving(true);
    try {
      await savePreferences({ preferences: changes }).unwrap();
      setDraft({});
      toast.success("Notification settings saved.");
    } catch {
      toast.error(
        "Could not save your notification settings. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Sticks under the site navbar, as on Personal Settings, so Save stays in reach. */}
      <div className="sticky top-16 md:top-[70px] z-30 -mt-3 flex flex-row items-center justify-between gap-4 border-b border-borderColor bg-whiteColor min-h-[66px] pt-3 pb-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-headerColor leading-tight">
            Notification Settings
          </h1>
          <p className="text-sm text-descriptionColor mt-1">
            Choose what you hear about, and where.
          </p>
        </div>

        <ButtonReuseable
          type="button"
          onClick={handleSave}
          disabled={!hasUnsavedChanges}
          loading={isSaving}
          title="Save Changes"
          sendingMsg={"Saving..."}
          className="disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none disabled:active:scale-100"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-primaryColor/15 bg-primaryColor/5 px-4 py-3 text-sm text-descriptionColor">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primaryColor" />
        <p>
          Changes apply to new notifications. Notifications you already received
          stay in your list. Push notifications come from the Mind Unite app on
          your phone.
        </p>
      </div>

      {isError ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white px-6 py-10 text-center">
          <p className="text-sm text-descriptionColor">
            Your notification settings could not be loaded.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 cursor-pointer text-sm font-semibold text-primaryColor hover:underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-headerColor">
                  What you hear about
                </h2>
                <p className="text-sm text-grayColor1">
                  Turn each kind of notification on or off for each place it can
                  reach you.
                </p>
              </div>
              {!isLoading && editable.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAll(everyEditableOff)}
                  className="cursor-pointer rounded-lg border border-borderColor bg-white px-3 py-1.5 text-sm font-medium text-descriptionColor transition-colors hover:border-primaryColor/40 hover:text-primaryColor"
                >
                  {everyEditableOff ? "Turn all on" : "Turn all off"}
                </button>
              )}
            </div>

            {/* Desktop and tablet: one row per category, one column per channel. */}
            <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] max-md:hidden">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-gray-100 bg-[#F8FAFC]">
                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Notification
                    </th>
                    {CHANNEL_ORDER.map((channel) => (
                      <th key={channel} className="w-32 px-4 py-3 text-center">
                        <span className="block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          {CHANNEL_TEXT[channel].label}
                        </span>
                        <span className="block text-[11px] font-normal text-grayColor1">
                          {CHANNEL_TEXT[channel].hint}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading
                    ? Array.from({ length: 6 }).map((_, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4">
                            <Bone className="h-4 w-40" />
                            <Bone className="mt-2 h-3 w-64" />
                          </td>
                          {CHANNEL_ORDER.map((channel) => (
                            <td key={channel} className="px-4 py-4">
                              <Bone className="mx-auto h-5 w-9 rounded-full" />
                            </td>
                          ))}
                        </tr>
                      ))
                    : editable.map((category) => (
                        <tr
                          key={category.key}
                          className="transition-colors hover:bg-gray-50/50"
                        >
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-headerColor">
                              {category.label}
                            </p>
                            <p className="mt-0.5 text-xs text-grayColor1">
                              {category.description}
                            </p>
                          </td>
                          {CHANNEL_ORDER.map((channel) => (
                            <td key={channel} className="px-4 py-4">
                              <div className="flex items-center justify-center">
                                <ChannelSwitch
                                  category={category}
                                  channel={channel}
                                  value={valueOf(category, channel)}
                                  onChange={(enabled) =>
                                    setChoice(category.key, channel, enabled)
                                  }
                                />
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            {/* Phone: one card per category, one line per channel it sends on. */}
            <ul className="space-y-3 md:hidden">
              {isLoading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <li
                      key={index}
                      className="rounded-xl border border-borderColor bg-white p-4"
                    >
                      <Bone className="h-4 w-36" />
                      <Bone className="mt-2 h-3 w-56" />
                      <Bone className="mt-4 h-5 w-full" />
                    </li>
                  ))
                : editable.map((category) => (
                    <li
                      key={category.key}
                      className="rounded-xl border border-borderColor bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                    >
                      <p className="text-sm font-semibold text-headerColor">
                        {category.label}
                      </p>
                      <p className="mt-0.5 text-xs text-grayColor1">
                        {category.description}
                      </p>
                      <div className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
                        {CHANNEL_ORDER.filter(
                          (channel) => category.channels[channel] !== null,
                        ).map((channel) => (
                          <label
                            key={channel}
                            className="flex items-center justify-between gap-3 py-2.5"
                          >
                            <span className="text-sm text-descriptionColor">
                              {CHANNEL_TEXT[channel].label}
                              <span className="ml-1.5 text-xs text-grayColor1">
                                {CHANNEL_TEXT[channel].hint}
                              </span>
                            </span>
                            <ChannelSwitch
                              category={category}
                              channel={channel}
                              value={valueOf(category, channel)}
                              onChange={(enabled) =>
                                setChoice(category.key, channel, enabled)
                              }
                            />
                          </label>
                        ))}
                      </div>
                    </li>
                  ))}
            </ul>
          </section>

          {!isLoading && essential.length > 0 && (
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-bold text-headerColor">
                  Always on
                </h2>
                <p className="text-sm text-grayColor1">
                  These keep your account safe, so they cannot be turned off.
                </p>
              </div>
              <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
                {essential.map((category) => (
                  <li
                    key={category.key}
                    className="flex items-start gap-3 px-5 py-4 sm:px-6"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primaryColor/10 text-primaryColor">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-headerColor">
                        {category.label}
                      </p>
                      <p className="mt-0.5 text-xs text-grayColor1">
                        {category.description}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-descriptionColor">
                      <Lock className="h-3 w-3" />
                      Always on
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
