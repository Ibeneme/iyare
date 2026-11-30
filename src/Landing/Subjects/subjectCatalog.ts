/**
 * Subject groups on /subjects. Shared by SubjectsGridSection (the cards) and the Course
 * structured data in config/seo.ts.
 */
export type SubjectIcon = "Beaker" | "Brain" | "Calculator" | "Code2" | "Globe2";

export interface SubjectCategory {
  id: string;
  title: string;
  items: string[];
  description: string;
  icon: SubjectIcon;
  tone: string;
}

export const SUBJECT_CATEGORIES: SubjectCategory[] = [
  {
    id: "core-subjects",
    title: "Core Subjects",
    items: ["Mathematics", "English Language"],
    description: "The base of every exam. Master these and WAEC and JAMB feel far less scary.",
    icon: "Calculator",
    tone: "lp-card--soft",
  },
  {
    id: "reasoning-logic",
    title: "Reasoning & Logic",
    items: ["Non-Verbal Reasoning", "Verbal Reasoning"],
    description: "Sharpen your thinking and breeze through aptitude tests.",
    icon: "Brain",
    tone: "lp-card--yellow",
  },
  {
    id: "languages",
    title: "Languages",
    items: ["English", "French", "Igbo", "Yoruba", "Hausa"],
    description: "Speak and write the languages that matter to you, and score top marks in them.",
    icon: "Globe2",
    tone: "lp-card--sand",
  },
  {
    id: "science",
    title: "Science",
    items: ["Physics", "Chemistry", "Biology"],
    description: "Make sense of the world around you and get ahead in STEM.",
    icon: "Beaker",
    tone: "lp-card--soft",
  },
  {
    id: "digital-skills",
    title: "Digital Skills",
    items: ["UI/UX Design", "Frontend Web Dev", "Python Basics"],
    description: "Learn to code and design today, and open doors to a global career.",
    icon: "Code2",
    tone: "lp-card--yellow",
  },
];
