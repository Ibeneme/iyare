/**
 * Home-page FAQ content. Shared by FaqSection (what visitors read) and the FAQPage
 * structured data (what search engines read), so the two can never drift apart.
 * Answers use **bold** markers; plain-text versions are made with faqAnswerText().
 */
export type FaqIcon = "BarChart3" | "BookOpen" | "CheckCircle" | "Globe2" | "GraduationCap" | "Laptop" | "UserPlus";

export interface FaqItem {
  question: string;
  answer: string[];
  icon: FaqIcon;
}


export const FAQS: FaqItem[] = [
  { question: "How do I register my child?", icon: "UserPlus", answer: [
    "1. Visit yare.ng and press **Get started**.", "2. Enter your phone number or email.", "3. Pick a plan, or begin with the free trial.",
    "4. Add your child’s name, class and school.", "5. That’s it. Login details arrive by SMS and email." ] },
  { question: "How experienced are the teachers?", icon: "GraduationCap", answer: [
    "Every teacher is a **verified graduate** with 3 to 15+ years in the classroom. Many are WAEC/JAMB examiners, former heads of department or ex-British Council trainers, and we accept only the top 5% of applicants." ] },
  { question: "Do you prepare children for the 11+?", icon: "CheckCircle", answer: [
    "Yes. Our **dedicated 11+ programme** for UK independent schools covers verbal reasoning, non-verbal reasoning, maths and English in GL, CEM and ISEB styles." ] },
  { question: "How are classes delivered?", icon: "Laptop", answer: [
    "Classes run live on video in small groups of up to 12. Learners get chat, a whiteboard, polls and breakout rooms, and recordings stay available around the clock." ] },
  { question: "Which countries do you serve?", icon: "Globe2", answer: [
    "Families in **Nigeria, the UK, USA, Canada, UAE and 20+ other countries** learn with us. With an internet connection, your child can join from anywhere." ] },
  { question: "Which curricula do you teach?", icon: "BookOpen", answer: [
    "We cover **several curricula** so no child falls behind:", "**British • Nigerian • Australian • Ontario • US • EYFS**", "You can switch at any time in parent settings." ] },
  { question: "How can I follow my child’s progress?", icon: "BarChart3", answer: [
    "The **learner portal** shows a **monthly report** with:", "• Topics covered in class", "• Strengths and areas needing extra help", "• Overall progress and next steps",
    "Teachers are **always reachable** by chat or call to talk about your child’s growth." ] },
  { question: "Does the content match my child’s school syllabus?", icon: "CheckCircle", answer: [
    "Yes. We **map every lesson** to your child’s school syllabus. Enter the school and class and we line the content up automatically, whether it is Lagos International School, Grange or a public school in Kano." ] },
];

/** An answer as plain text for structured data: bold markers removed, lines joined. */
export const faqAnswerText = (f: FaqItem) => f.answer.map((l) => l.replace(/\*\*(.+?)\*\*/g, "$1")).join(" ");
