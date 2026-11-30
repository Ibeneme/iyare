/**
 * Open roles on /careers. Shared by OpenRolesSection (the cards) and the JobPosting
 * structured data built in config/seo.ts.
 *
 * Google only accepts job markup for roles that are genuinely open: when a role is filled,
 * remove it here (or move `validThrough` into the past) so the listing drops out of search.
 */
export type EmploymentType = "Full-time" | "Part-time" | "Contract";

export interface Salary {
  currency: "NGN" | "USD";
  min: number;
  max: number;
  per: "year" | "month";
}

export interface JobLocation {
  /** What the card shows, e.g. "Lagos, Nigeria (Hybrid)". */
  label: string;
  /** City for on-site and hybrid roles. Omit for fully remote roles. */
  city?: string;
  region?: string;
  remote: boolean;
  /** Where remote applicants must live, as country codes (ISO 3166-1 alpha-2). */
  applicantCountries?: string[];
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: JobLocation;
  type: EmploymentType;
  salary?: Salary;
  perks: string[];
  description: string;
  /** ISO date the role was opened. */
  datePosted: string;
  /** ISO date the listing expires. */
  validThrough: string;
  /** 1200x630 share card (scripts/og-cards.py makes one per role). Falls back to /og/careers.png. */
  ogImage?: string;
}

export const CAREERS_EMAIL = "careers@yare.education";

const WEST_AFRICA = ["NG", "GH", "SN", "CI", "BJ", "TG", "SL", "LR", "GM", "BF", "ML", "NE", "GN", "GW", "CV", "MR"];

export const OPEN_ROLES: Job[] = [
  {
    id: "senior-full-stack-engineer",
    title: "Senior Full-Stack Engineer",
    department: "Engineering",
    location: { label: "Lagos, Nigeria (Hybrid)", city: "Lagos", region: "Lagos", remote: false },
    type: "Full-time",
    salary: { currency: "NGN", min: 8_000_000, max: 12_000_000, per: "year" },
    perks: ["Equity", "Health Insurance", "Learning Budget", "Relocation Support"],
    description: "Shape the future of learning in Africa by leading our React and Node stack.",
    datePosted: "2026-11-30",
    validThrough: "2027-02-28",
    ogImage: "/og/careers/senior-full-stack-engineer.png",
  },
  {
    id: "content-creator-science-math",
    title: "Content Creator (Science & Math)",
    department: "Curriculum",
    location: { label: "Remote (Nigeria)", remote: true, applicantCountries: ["NG"] },
    type: "Full-time",
    salary: { currency: "NGN", min: 3_500_000, max: 5_000_000, per: "year" },
    perks: ["Flexible Hours", "Creative Freedom", "Teacher Training"],
    description: "Craft lively WAEC and JAMB lessons that spark curiosity in 100,000+ students.",
    datePosted: "2026-11-30",
    validThrough: "2027-02-28",
    ogImage: "/og/careers/content-creator-science-math.png",
  },
  {
    id: "customer-success-lead",
    title: "Customer Success Lead",
    department: "Support",
    location: { label: "Abuja, Nigeria", city: "Abuja", region: "Federal Capital Territory", remote: false },
    type: "Full-time",
    salary: { currency: "NGN", min: 4_000_000, max: 6_000_000, per: "year" },
    perks: ["Performance Bonus", "Parental Leave", "Team Offsites"],
    description: "Be the friendly voice of Yare Height Learning Hub and help every family succeed.",
    datePosted: "2026-11-30",
    validThrough: "2027-02-28",
    ogImage: "/og/careers/customer-success-lead.png",
  },
  {
    id: "ui-ux-designer",
    title: "UI/UX Designer",
    department: "Design",
    location: { label: "Remote (West Africa)", remote: true, applicantCountries: WEST_AFRICA },
    type: "Contract",
    salary: { currency: "NGN", min: 500_000, max: 800_000, per: "month" },
    perks: ["Remote First", "Design Tools", "Mentorship"],
    description: "Design learning experiences that feel natural to Nigerian students.",
    datePosted: "2026-11-30",
    validThrough: "2027-02-28",
    ogImage: "/og/careers/ui-ux-designer.png",
  },
];

/** "₦8M – ₦12M / year", matching the wording the cards used before. */
export const salaryLabel = (s: Salary) => {
  const sym = s.currency === "NGN" ? "₦" : "$";
  const fmt = (n: number) =>
    n >= 1_000_000 ? `${sym}${+(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${sym}${+(n / 1_000).toFixed(1)}k` : `${sym}${n}`;
  return `${fmt(s.min)} – ${fmt(s.max)} / ${s.per}`;
};

/** Roles whose listing hasn't expired (by date only, so it is stable through the day). */
export const activeRoles = (today = new Date().toISOString().slice(0, 10)) =>
  OPEN_ROLES.filter((r) => r.validThrough >= today);
