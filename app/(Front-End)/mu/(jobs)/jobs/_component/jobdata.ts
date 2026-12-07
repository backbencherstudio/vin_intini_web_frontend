import {
  employmentOfferingOptions,
  employmentTypeOptions,
  levelOptions,
  locationTypeOptions,
  networkOptions,
  normalizeLevelOptionValue,
  salaryTypeOptions,
} from "@/public/demoData/RealData";

export interface FilterOption {
  label: string;
  value: string;
}

export interface JobItem {
  id: string | number;
  title: string;
  company: string;
  companyUrl?: string;
  logo: string;
  location: string;
  jobType: "full-time" | "part-time" | "remote" | "short-term";
  workplaceType: "On-site" | "Remote" | "Hybrid";
  postedTime: string;
  easyApply: boolean;
  isVerified?: boolean;
  appliedCount: number;
}

export const FILTER_JOB_TYPE_OPTIONS: FilterOption[] = employmentTypeOptions.map(
  (opt) => ({ label: opt.label, value: opt.value }),
);

export const JOB_TYPE_OPTIONS: FilterOption[] = [
  { label: "All", value: "all" },
  ...FILTER_JOB_TYPE_OPTIONS,
];

export const WORKPLACE_TYPE_OPTIONS: FilterOption[] = locationTypeOptions.map(
  (opt) => ({ label: opt.label, value: opt.value }),
);

export const NETWORK_OPTIONS: FilterOption[] = networkOptions.map((opt) => ({
  label: opt.label,
  value: opt.value,
}));

// Backward-compatible alias
export const INDUSTRY_OPTIONS: FilterOption[] = NETWORK_OPTIONS;

export const EXPERIENCE_LEVEL_OPTIONS: FilterOption[] = levelOptions.map(
  (opt) => ({ label: opt.label, value: opt.value }),
);

export const FILTER_SALARY_TYPE_OPTIONS: FilterOption[] = salaryTypeOptions.map(
  (opt) => ({ label: opt.label, value: opt.value }),
);

export const FILTER_EMPLOYMENT_OFFERING_OPTIONS: FilterOption[] =
  employmentOfferingOptions.map((opt) => ({
    label: opt.label,
    value: opt.value,
  }));

/**
 * Normalize legacy snake_case or historical level tokens (e.g. from URL bookmarks)
 * into canonical Experience Level values used by the UI and API.
 */
export const normalizeFilterLevelToken = (token: string): string => {
  const trimmed = String(token || "").trim();
  const lower = trimmed.toLowerCase();
  const snakeLegacyMap: Record<string, string> = {
    entry_level: "Entry-Level (Bachelor's Degree)",
    "entry-level": "Entry-Level (Bachelor's Degree)",
    mid_level: "Mid-Level (Master's Degree)",
    "mid-level": "Mid-Level (Master's Degree)",
    senior_level: "Senior-Level (Doctorate)",
    "senior-level": "Senior-Level (Doctorate)",
    lead_manager: "Lab Director / Manager",
    "lead / manager": "Lab Director / Manager",
    director: "Lab Director / Manager",
    executive_level: "Executive (e.g., Dean)",
    "executive-level": "Executive (e.g., Dean)",
    executive: "Executive (e.g., Dean)",
    "executive (ie dean)": "Executive (e.g., Dean)",
    "executive (i.e., dean)": "Executive (e.g., Dean)",
  };
  return snakeLegacyMap[lower] || normalizeLevelOptionValue(trimmed);
};

/**
 * Build a clean page heading for single or multi-selected employment types.
 */
export const getEmploymentTypeHeading = (
  employmentTypeParam: string | undefined,
  defaultHeading: string,
  suffix: string = "Jobs",
): string => {
  const tokens = String(employmentTypeParam || "")
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t !== "" && t.toLowerCase() !== "all");

  if (tokens.length === 0) return defaultHeading;
  if (tokens.length > 1) return `Filtered ${suffix}`;

  const matched = FILTER_JOB_TYPE_OPTIONS.find(
    (opt) => opt.value.toLowerCase() === tokens[0].toLowerCase(),
  );
  if (!matched) return `Filtered ${suffix}`;
  if (matched.value === "internship") {
    return suffix === "Jobs" ? "Internships" : `Internship ${suffix}`;
  }
  return `${matched.label} ${suffix}`;
};

export const INITIAL_JOB_DATA: JobItem[] = [
  {
    id: 1,
    title: "UI/UX Designer- Betopia Group- Job ID:1496956",
    company: "www.betopiagroup.com/career",
    companyUrl: "https://betopiagroup.com",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60",
    location: "Dhaka, Gulshan 1 (On-site)",
    jobType: "full-time",
    workplaceType: "Remote",
    postedTime: "1 Week ago",
    easyApply: true,
    isVerified: true,
    appliedCount: 455,
  },
  {
    id: 2,
    title: "Consultant - Job ID:1345634",
    company: "HCL Financial Services",
    logo: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100&auto=format&fit=crop&q=60",
    location: "Ontario CA",
    jobType: "full-time",
    workplaceType: "Remote",
    postedTime: "1 Week ago",
    easyApply: true,
    isVerified: false,
    appliedCount: 455,
  },
  {
    id: 3,
    title: "Entry Level Financial Advisor (Remote)",
    company: "Financial Fire",
    logo: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&auto=format&fit=crop&q=60",
    location: "United States (Remote)",
    jobType: "remote",
    workplaceType: "Remote",
    postedTime: "1 Week ago",
    easyApply: true,
    isVerified: false,
    appliedCount: 455,
  },
  {
    id: 4,
    title: "Remote Travel Agent",
    company: "Exhilarating Getaways Travel",
    logo: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=100&auto=format&fit=crop&q=60",
    location: "San Jose, CA (Remote)",
    jobType: "remote",
    workplaceType: "Remote",
    postedTime: "2 Week ago",
    easyApply: true,
    isVerified: false,
    appliedCount: 455,
  },
];
