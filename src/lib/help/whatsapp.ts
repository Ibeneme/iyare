/**
 * Pre-filled WhatsApp message for handing a conversation to the support team, so the user
 * doesn't have to explain again. Uses the official number in config/site.ts.
 */
import { whatsappLink } from "../../config/site";
import type { HelpRole } from "./types";

export interface HandoffContext {
  role: HelpRole;
  name?: string;
  email?: string;
  /** Page the user was on (pathname). */
  page?: string;
  /** What they asked, in their own words. */
  question?: string;
  /** Help article the bot answered with, if any. */
  articleTitle?: string;
  /** Troubleshooting steps already tried. */
  triedSteps?: number;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export const buildHandoffMessage = (c: HandoffContext): string => {
  const lines = [
    "Hello Yare Height support 👋",
    "",
    `I'm a ${c.role === "parent" ? "Parent" : "Student"}${c.name ? `: ${clip(c.name, 60)}` : ""}${c.email ? ` (${clip(c.email, 80)})` : ""}.`,
  ];
  if (c.question) lines.push(`My question: ${clip(c.question.trim(), 500)}`);
  if (c.articleTitle) {
    lines.push(
      c.triedSteps
        ? `I tried the "${c.articleTitle}" steps (${c.triedSteps} step${c.triedSteps === 1 ? "" : "s"}) but it's still not working.`
        : `The help article "${c.articleTitle}" didn't solve it.`,
    );
  }
  if (c.page) lines.push(`Page: ${clip(c.page, 120)}`);
  lines.push("", "Thank you!");
  return lines.join("\n");
};

/** wa.me link with the hand-off message filled in. */
export const handoffLink = (c: HandoffContext) => whatsappLink(buildHandoffMessage(c));
