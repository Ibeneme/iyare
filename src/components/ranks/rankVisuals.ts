import type { LucideIcon } from "lucide-react";
import {
  Anchor,
  Award,
  Bell,
  BookMarked,
  Brain,
  CalendarCheck,
  CalendarHeart,
  CheckCheck,
  Code2,
  Compass,
  Crown,
  Eye,
  Flame,
  Footprints,
  Gem,
  GraduationCap,
  Hand,
  HandHeart,
  Heart,
  HeartHandshake,
  Landmark,
  Layers,
  Library,
  Lightbulb,
  Medal,
  Megaphone,
  Moon,
  Mountain,
  PenTool,
  Presentation,
  Rocket,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Target,
  Timer,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import type { RankRole } from "../../lib/identity";

/** Emblem per tier for each role's ladder (10 student, 9 parent, 8 teacher tiers). */
export const TIER_ICONS: Record<RankRole, LucideIcon[]> = {
  student: [Sparkles, Star, Flame, Zap, GraduationCap, ScrollText, Trophy, Brain, Medal, Crown],
  parent: [HeartHandshake, Users, Anchor, Megaphone, Landmark, HandHeart, Medal, Sun, Gem],
  teacher: [Compass, Lightbulb, Presentation, BookMarked, PenTool, Award, Mountain, Sun],
};

/**
 * Colour band (rank-tier-0 … rank-tier-9 in ranks.css) for a tier, spread across the ladder so
 * every role's first rank is green and its top rank is the prismatic one.
 */
export const tierTone = (index: number, total: number) => (total <= 1 ? 0 : Math.round((index * 9) / (total - 1)));

/** Icon and medal colours per badge id (ids come from the API). */
export const BADGE_VISUALS: Record<string, { icon: LucideIcon; from: string; to: string; glow: string }> = {
  // students
  first_bell: { icon: Bell, from: "#ffe58a", to: "#d9a21b", glow: "rgba(230,170,30,.55)" },
  early_bird: { icon: Sunrise, from: "#ffc9a3", to: "#ef7d45", glow: "rgba(240,125,70,.5)" },
  streak_7: { icon: CalendarCheck, from: "#ffb3a7", to: "#e0523f", glow: "rgba(225,85,65,.5)" },
  multi_subject: { icon: Layers, from: "#a9e6ff", to: "#3f8fd1", glow: "rgba(65,145,210,.5)" },
  perfect_term: { icon: Target, from: "#d7c4ff", to: "#7652d6", glow: "rgba(120,85,215,.5)" },
  streak_14: { icon: Flame, from: "#ffcf8a", to: "#f05a28", glow: "rgba(240,90,40,.55)" },
  streak_30: { icon: Mountain, from: "#ffb3d1", to: "#c2185b", glow: "rgba(194,24,91,.5)" },
  night_owl: { icon: Moon, from: "#b7c4ff", to: "#3949ab", glow: "rgba(57,73,171,.5)" },
  active_participant: { icon: Hand, from: "#9fe8d6", to: "#2f9a85", glow: "rgba(45,155,135,.5)" },
  top_of_class: { icon: Trophy, from: "#ffe58a", to: "#c99a1c", glow: "rgba(230,170,30,.6)" },
  sandbox_coder: { icon: Code2, from: "#a9e6ff", to: "#1f4bff", glow: "rgba(31,75,255,.5)" },
  // parents
  first_step: { icon: Footprints, from: "#c8ec95", to: "#5f9233", glow: "rgba(95,145,50,.5)" },
  consistency_champion: { icon: ShieldCheck, from: "#9fe8d6", to: "#2f9a85", glow: "rgba(45,155,135,.5)" },
  active_watcher: { icon: Eye, from: "#a9e6ff", to: "#3f8fd1", glow: "rgba(65,145,210,.5)" },
  multi_ward_hero: { icon: Users, from: "#ffd0ec", to: "#c2509a", glow: "rgba(195,80,155,.45)" },
  early_bird_payer: { icon: Sunrise, from: "#ffe58a", to: "#ef7d45", glow: "rgba(240,125,70,.5)" },
  term_supporter: { icon: CalendarHeart, from: "#d7c4ff", to: "#7652d6", glow: "rgba(120,85,215,.5)" },
  full_ward_attendance: { icon: CheckCheck, from: "#c8ec95", to: "#2f9a85", glow: "rgba(45,155,135,.5)" },
  // teachers
  first_lecture: { icon: Presentation, from: "#ffe58a", to: "#d9a21b", glow: "rgba(230,170,30,.55)" },
  clockwork: { icon: Timer, from: "#a9e6ff", to: "#3f8fd1", glow: "rgba(65,145,210,.5)" },
  resource_builder: { icon: Library, from: "#c8ec95", to: "#5f9233", glow: "rgba(95,145,50,.5)" },
  full_house: { icon: Users, from: "#ffc9a3", to: "#ef7d45", glow: "rgba(240,125,70,.5)" },
  century_club: { icon: Medal, from: "#d7c4ff", to: "#7652d6", glow: "rgba(120,85,215,.5)" },
  fifty_sessions: { icon: Rocket, from: "#a9e6ff", to: "#3f8fd1", glow: "rgba(65,145,210,.5)" },
  zero_missed: { icon: CalendarCheck, from: "#c8ec95", to: "#5f9233", glow: "rgba(95,145,50,.5)" },
  student_favorite: { icon: Heart, from: "#ffc6e6", to: "#e2187e", glow: "rgba(226,24,126,.5)" },
};

export const FALLBACK_BADGE = { icon: Award, from: "#e5e7d8", to: "#8a9472", glow: "rgba(120,130,100,.4)" };

/** The few stats worth showing on each role's card, with friendly labels. */
export const STAT_LABELS: Record<RankRole, [key: string, label: string, suffix?: string][]> = {
  student: [
    ["classesJoined", "Classes joined"],
    ["currentStreak", "Day streak"],
    ["subjects", "Subjects"],
    ["attendance", "Attendance", "%"],
    ["participated", "Classes taken part in"],
    ["longestStreak", "Best streak"],
  ],
  parent: [
    ["wards", "Children"],
    ["payments", "Payments"],
    ["checkInWeeksInARow", "Weeks checked in"],
    ["activeDays", "Active days"],
    ["earlyRenewals", "Early renewals"],
    ["bestWardAttendance", "Best attendance", "%"],
  ],
  teacher: [
    ["sessionsHosted", "Sessions taught"],
    ["onTimeStarts", "On-time starts"],
    ["resourcesShared", "Materials shared"],
    ["averageTurnout", "Avg. turnout", "%"],
    ["loyalStudents", "Regular students"],
    ["missedLast30", "Missed (30 days)"],
  ],
};
