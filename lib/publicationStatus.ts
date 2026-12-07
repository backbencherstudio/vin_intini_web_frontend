import { BRAIN_HEALTH_INTEREST_OPTIONS } from "@/lib/onboardingConstants";

export const PUBLICATION_CATEGORY_OPTIONS = [
  {
    value: "academic_peer_reviewed_journals",
    label: "Academic/Peer-Reviewed Journal",
  },
  {
    value: "case_studies_clinical_publications",
    label: "Case Study / Clinical Publication",
  },
  {
    value: "student_research_papers",
    label: "Student Research / Paper",
  },
  {
    value: "government_institutional_reports",
    label: "Government or Institutional Report",
  },
  {
    value: "popular_news_magazines_tertiary_overviews",
    label: "Popular News, Magazine, Tertiary Overview",
  },
];

export const parsePublicationFocusList = (
  focusValue?: unknown,
  focusesArray?: unknown,
): string[] => {
  const rawList: string[] = [];

  if (Array.isArray(focusesArray) && focusesArray.length > 0) {
    focusesArray.forEach((item) => {
      const clean = String(item ?? "").trim();
      if (clean) rawList.push(clean);
    });
  } else if (Array.isArray(focusValue)) {
    focusValue.forEach((item) => {
      const clean = String(item ?? "").trim();
      if (clean) rawList.push(clean);
    });
  } else if (typeof focusValue === "string") {
    const trimmed = focusValue.trim();
    if (trimmed) {
      if (trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            parsed.forEach((item) => {
              const clean = String(item ?? "").trim();
              if (clean) rawList.push(clean);
            });
          }
        } catch {
          // fallback to string parsing below
        }
      }
      if (rawList.length === 0) {
        const parts = trimmed.includes(",") ? trimmed.split(",") : [trimmed];
        parts.forEach((part) => {
          const clean = part.trim();
          if (clean) rawList.push(clean);
        });
      }
    }
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  rawList.forEach((item) => {
    const matchedOption = PUBLICATION_FOCUS_OPTIONS.find(
      (opt) => opt.value.toLowerCase() === item.toLowerCase(),
    );
    const canonical = matchedOption?.value || item;
    const key = canonical.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(canonical);
    }
  });

  return unique;
};

export const LEGACY_PUBLICATION_CATEGORY_LABELS: Record<string, string> = {
  professional: "Professional Publications",
  university: "University Publications",
  freelance: "Freelance Publications",
  other: "Other Publications",
};

export const PUBLICATION_FILTER_CATEGORY_OPTIONS = [
  { value: "all", label: "All Categories" },
  ...PUBLICATION_CATEGORY_OPTIONS,
];

export const getPublicationCategoryLabel = (
  category?: string | null,
): string => {
  const raw = String(category || "").trim();
  if (!raw) return "Research";
  const lower = raw.toLowerCase();
  const matched = PUBLICATION_CATEGORY_OPTIONS.find(
    (opt) => opt.value === lower || opt.label.toLowerCase() === lower,
  );
  if (matched) return matched.label;
  if (LEGACY_PUBLICATION_CATEGORY_LABELS[lower]) {
    return LEGACY_PUBLICATION_CATEGORY_LABELS[lower];
  }
  return raw
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const PUBLICATION_NETWORK_OPTIONS = [
  {
    value: "psychology",
    label: "Psychology, Psychiatry, Counseling, etc.",
  },
  {
    value: "neuroscience",
    label: "Neuroscience, Neurology, etc.",
  },
];

export const PUBLICATION_FOCUS_OPTIONS = BRAIN_HEALTH_INTEREST_OPTIONS.map(
  (topic) => ({
    value: topic,
    label: topic,
  }),
);

export const PUBLICATION_STATUS_OPTIONS = [
  { value: "published", label: "Published" },
  { value: "complete", label: "Complete" },
  { value: "seeking_peer_review", label: "Seeking Peer Review" },
  { value: "inactive", label: "Inactive" },
];

export const PUBLICATION_FILTER_STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  ...PUBLICATION_STATUS_OPTIONS,
  { value: "draft", label: "Draft" },
];

export const normalizePublicationStatus = (status?: string | null): string => {
  const token = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (!token || token === "active" || token === "publish") return "published";
  if (token === "completed") return "complete";
  if (token === "peer_review") return "seeking_peer_review";
  return token;
};

export const isPublicationLiveStatus = (status?: string | null): boolean => {
  const norm = normalizePublicationStatus(status);
  return (
    norm === "published" ||
    norm === "complete" ||
    norm === "seeking_peer_review"
  );
};

export const getPublicationStatusLabel = (status?: string | null): string => {
  const norm = normalizePublicationStatus(status);
  if (norm === "published") return "Published";
  if (norm === "complete") return "Complete";
  if (norm === "seeking_peer_review") return "Seeking Peer Review";
  if (norm === "inactive") return "Inactive";
  if (norm === "draft") return "Draft";
  return status ? String(status) : "Published";
};

export const getPublicationStatusBadgeClasses = (
  status?: string | null,
): string => {
  const norm = normalizePublicationStatus(status);
  if (norm === "seeking_peer_review") {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  if (norm === "complete") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (norm === "published") {
    return "bg-[#E6F8F6] text-[#009dae] border-[#b2e7e2]";
  }
  if (norm === "inactive") {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
};

export const normalizeOptionalReferenceUrl = (raw?: string | null): string => {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (/^www\./i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
};

export const isValidOptionalHttpUrl = (raw?: string | null): boolean => {
  const normalized = normalizeOptionalReferenceUrl(raw);
  if (!normalized) return true;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export interface PublicationPublisherMeta {
  name: string | null;
  image: string | null;
  profileHref: string | null;
}

export const getPublicationPublisherMeta = (publication?: {
  industry_id?: number | null;
  creator_id?: number | null;
  industry?: { id?: number; name?: string | null; image?: string | null; logo?: string | null } | null;
  user?: { id?: number; username?: string | null; name?: string | null; image?: string | null } | null;
  creator?: { id?: number; username?: string | null; name?: string | null; profile_image?: string | null } | null;
} | null): PublicationPublisherMeta => {
  if (!publication) {
    return { name: null, image: null, profileHref: null };
  }

  const name =
    publication.industry?.name ||
    publication.user?.name ||
    publication.creator?.name ||
    null;

  const image =
    publication.industry?.image ||
    publication.industry?.logo ||
    publication.user?.image ||
    publication.creator?.profile_image ||
    null;

  const industryTargetId = publication.industry?.id ?? publication.industry_id ?? null;
  const userIdentifier =
    publication.user?.username ||
    publication.creator?.username ||
    publication.user?.id ||
    publication.creator?.id ||
    publication.creator_id ||
    null;

  const profileHref =
    publication.industry || industryTargetId
      ? industryTargetId
        ? `/mu/industry/${industryTargetId}`
        : null
      : userIdentifier
        ? `/mu/profile/${userIdentifier}`
        : null;

  return { name, image, profileHref };
};
