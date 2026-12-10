import { AcademicIcon, AdvertizementIcon, BasicUserIcon, CategoryIcon, FacilitesIcon, NeuroscienceIcon, PartnerIcon, PostBaccAdminIcon, PremiumUserIcon, ProUserIcon, ResendenceIcon, SubPlanIcon, SubscriptIcon, SubTranscIcon, UniversitiseIcon, UserManagementIcon } from "@/public/svgIcons/AdminIcon";
import {
  List,
  Brain,
  Shapes,
  Settings,
  Shield,
  Sparkles,
  Mail,
  ClipboardCheck,
  ClipboardList,
  Database,
  Flag,
  FlaskConical,
  Pill,
  Briefcase,
  Building2,
  MapPin,
  FileText,
  Newspaper,
  UsersRound,
} from "lucide-react";
import { LuChartNoAxesColumn } from "react-icons/lu";
import { MdOutlineDashboardCustomize } from "react-icons/md";

export interface SidebarChild {
  id: string;
  name: string;
  href: string;
  icon: React.ElementType;
}

export interface SidebarItem {
  id: string;
  name: string;
  href?: string;
  icon: React.ElementType;
  children?: SidebarChild[];
  /** Extra route prefixes (e.g. detail pages) that belong to this group. */
  matchPaths?: string[];
}

export const SidebarData: SidebarItem[] = [
  {
    id: "dashboard",
    name: "Dashboard",
    href: "/dashboard",
    icon: MdOutlineDashboardCustomize,
  },

  {
    // Reports cover posts, jobs, products, groups and profiles, so this is its own section.
    id: "safety-reports",
    name: "Safety & Reports",
    href: "/dashboard/safety-reports",
    icon: Flag,
  },

  {
    id: "users",
    name: "Users Management",
    icon: UserManagementIcon,
    matchPaths: ["/dashboard/user-management/users"],
    children: [
      {
        id: "users-overview",
        name: "Overview",
        href: "/dashboard/user-management/overview",
        icon: LuChartNoAxesColumn,
      },
      {
        id: "basic-users",
        name: "Basic Users",
        href: "/dashboard/user-management/basic-user",
        icon: BasicUserIcon,
      },
      {
        id: "premium-users",
        name: "Premium Users",
        href: "/dashboard/user-management/premium-users",
        icon: PremiumUserIcon,
      },
      {
        id: "pro-users",
        name: "Industry Pro Users",
        href: "/dashboard/user-management/pro-users",
        icon: ProUserIcon,
      },
      {
        id: "leave-management",
        name: "Leave Request",
        href: "/dashboard/user-management/leave-management",
        icon: ClipboardCheck,
      },
    ],
  },

  {
    id: "post-management",
    name: "Post Management",
    href: "/dashboard/post-management",
    icon: Newspaper,
  },

  {
    id: "group-management",
    name: "Group Management",
    href: "/dashboard/group-management",
    icon: UsersRound,
  },

  {
    id: "subscription",
    name: "Subscription",
    // href: "/dashboard/subscription",
    icon: SubscriptIcon,
    children: [
      {
        id: "subscription-overview",
        name: "Overview",
        href: "/dashboard/subscription/overview",
        icon: LuChartNoAxesColumn,
      },
      {
        id: "plan-pricing",
        name: "Plans & Pricing",
        href: "/dashboard/subscription/plan-pricing",
        icon: SubPlanIcon,
      },
    ]
  },

  // {
  //   id: "payments",
  //   name: "Payment Management",
  //   href: "/dashboard/payments",
  //   icon: PaymentManagementIcon,
  // },

  {
    id: "advertise",
    name: "Advertisement Management",
    icon: AdvertizementIcon,
    children: [
      {
        id: "advertise-overview",
        name: "Overview",
        href: "/dashboard/advertisement/overview",
        icon: LuChartNoAxesColumn,
      },
      {
        id: "advertise-package-pricing",
        name: "Packages & Pricing",
        href: "/dashboard/advertisement/package-pricing",
        icon: SubPlanIcon,
      },
    ],
  },

  {
    id: "transactions",
    name: "Transactions",
    href: "/dashboard/transactions",
    icon: SubTranscIcon,
  },

  // {
  //   id: "platform-content",
  //   name: "Platform Content",
  //   icon: PlatFromIcon,
  //   children: [
  //     {
  //       id: "content",
  //       name: "Content Management",
  //       href: "/dashboard/platform-content",
  //       icon: List,
  //     },
  //     {
  //       id: "categories",
  //       name: "Categories",
  //       href: "/dashboard/categories",
  //       icon: Shapes,
  //     },
  //   ],
  // },

  {
    id: "academia",
    name: "Academia",
    icon: AcademicIcon,
    children: [
      {
        id: "universities",
        name: "Universities",
        href: "/dashboard/academia/universities",
        icon: UniversitiseIcon,
      },
      {
        id: "post-baccalaureate",
        name: "Post-Baccalaureate",
        href: "/dashboard/academia/post-baccalaureate",
        icon: PostBaccAdminIcon,
      },
      {
        id: "residencies",
        name: "Medical Programs & Residencies",
        href: "/dashboard/academia/residencies",
        icon: ResendenceIcon,
      },
      {
        id: "facilities",
        name: "Facilities",
        href: "/dashboard/academia/facilities",
        icon: FacilitesIcon,
      },
    ],
  },

  {
    id: "categories",
    name: "Categories",
    icon: CategoryIcon,
    children: [
      {
        id: "psychology",
        name: "Psychology",
        href: "/dashboard/categories/psychology",
        icon: Brain,
      },

      {
        id: "neuroscience",
        name: "Neuroscience",
        href: "/dashboard/categories/neuroscience",
        icon: NeuroscienceIcon,
      },
    ],
  },

  {
    id: "psychology-products",
    name: "Psychology Products",
    icon: Brain,
    children: [
      {
        id: "psychology-biotechnology",
        name: "Biotechnology",
        href: "/dashboard/psychology/biotechnology",
        icon: FlaskConical,
      },
      {
        id: "psychology-psychotropics",
        name: "Psychotropics",
        href: "/dashboard/psychology/psychotropics",
        icon: Pill,
      },
      {
        id: "psychology-publications",
        name: "Publications",
        href: "/dashboard/psychology/publications",
        icon: FileText,
      },
    ],
  },
  {
    id: "neuroscience-products",
    name: "Neuroscience Products",
    icon: NeuroscienceIcon,
    children: [
      {
        id: "neuroscience-biotechnology",
        name: "Biotechnology",
        href: "/dashboard/neuroscience/biotechnology",
        icon: FlaskConical,
      },
      {
        id: "neuroscience-psychotropics",
        name: "Psychotropics",
        href: "/dashboard/neuroscience/psychotropics",
        icon: Pill,
      },
      {
        id: "neuroscience-publications",
        name: "Publications",
        href: "/dashboard/neuroscience/publications",
        icon: FileText,
      },
    ],
  },

  {
    id: "jobs",
    name: "Job Management",
    href: "/dashboard/jobs",
    icon: Briefcase,
  },
  {
    id: "partner-program",
    name: "Partners",
    href: "/dashboard/partners",
    icon: PartnerIcon,
  },
  {
    id: "contact-messages",
    name: "Contact Messages",
    href: "/dashboard/contact-messages",
    icon: Mail,
  },
  {
    id: "master-data",
    name: "Master Data",
    icon: Database,
    children: [
      {
        id: "content-pages",
        name: "Content Pages",
        href: "/dashboard/settings/content-pages",
        icon: List,
      },
      {
        id: "city-management",
        name: "Cities & Locations",
        href: "/dashboard/settings/cities",
        icon: MapPin,
      },
      {
        id: "institution-reports",
        name: "Institution Reports",
        href: "/dashboard/institution-reports",
        icon: ClipboardList,
      },
      {
        id: "experience-organizations",
        name: "Experience Organizations",
        href: "/dashboard/settings/organizations",
        icon: Building2,
      },
      {
        id: "master-skills",
        name: "Skills",
        href: "/dashboard/settings/skills",
        icon: Sparkles,
      },
    ],
  },
  {
    id: "settings",
    name: "Settings",
    icon: Settings,
    children: [
      {
        id: "integration-settings",
        name: "Integrations",
        href: "/dashboard/settings/integrations",
        icon: Shapes,
      },
      {
        id: "security-settings",
        name: "Security Settings",
        href: "/dashboard/settings/security",
        icon: Shield,
      },
    ],
  },
];
