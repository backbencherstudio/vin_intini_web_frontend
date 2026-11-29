export const BRAIN_HEALTH_INTEREST_OPTIONS: readonly string[] = [
  "Psychology",
  "Neuroscience",
  "Psychiatry",
  "Counseling",
  "Biotech",
  "Psychotropics",
  "Publications",
  "Abnormal Psychology",
  "Behavioral Psychology",
  "Biopsychology",
  "Clinical Psychology",
  "Cognitive Psychology",
  "Counseling Psychology",
  "Developmental Psychology",
  "Educational Psychology",
  "Forensic Psychology",
  "Health Psychology",
  "Industrial Organizational Psychology",
  "Personality Psychology",
  "School Psychology",
  "Social Psychology",
  "Sport Psychology",
  "Affective Neuroscience",
  "Behavioral Neuroscience",
  "Clinical Neuroscience",
  "Cognitive Neuroscience",
  "Computational Neuroscience",
  "Developmental Neuroscience",
  "Neuroanatomy",
  "Neuroeconomics",
  "Neuroengineering",
  "Neurogenetics",
  "Neuroimaging",
  "Neurolinguistics",
  "Neuropsychology",
  "Neurophysiology",
  "Psychopharmacology",
];

export interface ProfileAlertPreferenceItem {
  key: "notify_jobs" | "notify_publications" | "notify_residency" | "notify_offers";
  label: string;
  description: string;
}

export const PROFILE_ALERT_PREFERENCES: readonly ProfileAlertPreferenceItem[] = [
  {
    key: "notify_jobs",
    label: "Email me about new jobs in my field",
    description: "Receive alerts for new openings matching your role and field.",
  },
  {
    key: "notify_publications",
    label: "Latest publications and research alerts",
    description: "Stay updated on new peer-reviewed publications and papers.",
  },
  {
    key: "notify_residency",
    label: "Program and residency updates",
    description: "Get notified about academic programs and medical residencies.",
  },
  {
    key: "notify_offers",
    label: "Premium features and special offers",
    description: "Hear about MindUnite membership updates and promotions.",
  },
];
