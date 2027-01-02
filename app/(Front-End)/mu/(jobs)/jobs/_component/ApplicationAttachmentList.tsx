import { Download, FileText } from "lucide-react";

/** One file sent with a job application, as the API lists it (`attachments`). */
export interface ApplicationAttachment {
  id: number | null;
  name: string;
  size: number | null;
  url: string | null;
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/**
 * The files an applicant sent (a resume, a CV and more). Applications from before
 * multiple files, or an older API, only have `resume_url`: that is shown as the one file.
 */
export function applicationFiles(application?: {
  attachments?: ApplicationAttachment[] | null;
  resume_url?: string | null;
}): ApplicationAttachment[] {
  if (application?.attachments?.length) {
    return application.attachments.filter((file) => file.url);
  }

  return application?.resume_url
    ? [
        {
          id: null,
          name: "Resume / CV",
          size: null,
          url: application.resume_url,
        },
      ]
    : [];
}

export default function ApplicationAttachmentList({
  files,
  emptyText = "No attachments uploaded",
}: {
  files: ApplicationAttachment[];
  emptyText?: string;
}) {
  if (files.length === 0) {
    return <p className="text-xs text-descriptionColor">{emptyText}</p>;
  }

  return (
    <ul className="w-full min-w-0 space-y-2">
      {files.map((file, index) => (
        <li
          key={file.id ?? `${file.name}-${index}`}
          className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-borderColor bg-white p-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primaryColor/10 text-primaryColor">
              <FileText className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-xs font-semibold text-headerColor md:text-sm"
                title={file.name}
              >
                {file.name}
              </p>
              {file.size ? (
                <p className="text-[11px] text-grayColor1">
                  {formatSize(file.size)}
                </p>
              ) : null}
            </div>
          </div>
          <a
            href={file.url ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primaryColor px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-primaryColor/90"
          >
            <Download className="h-3.5 w-3.5" />
            View
          </a>
        </li>
      ))}
    </ul>
  );
}
