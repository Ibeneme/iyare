import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store";
import { fetchPricing } from "../store/features/pricing/pricing.slice";
import { fetchPaymentMethods } from "../store/features/platform/platformSettings.slice";
import { fetchWardAccess } from "../store/features/access/access.slice";
import useAuth from "../hooks/useAuth";
import { trackFeature } from "../lib/analytics";
import { plansFromPricing } from "../config/structuredData";
import {
  continueFlow,
  notHelpful,
  respond,
  respondWithArticle,
  type BotContext,
  type BotFacts,
  type BotReply,
  type ChildFact,
} from "../lib/help/bot";
import { getArticle } from "../lib/help/search";
import { handoffLink } from "../lib/help/whatsapp";
import type { HelpRole } from "../lib/help/types";

export interface ChatMessage {
  id: string;
  from: "user" | "bot";
  text?: string;
  reply?: BotReply;
  /** Set once the user has answered "Did this help?" or a troubleshooting step. */
  answered?: "helpful" | "not_helpful" | "fixed" | "not_fixed";
}

interface SupportBotValue {
  /** null for roles the bot isn't for (teachers, admins, signed out). */
  role: HelpRole | null;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  messages: ChatMessage[];
  /** Free-text question. */
  ask: (text: string) => void;
  /** Show an article in the chat (from a suggestion or the Help Center). */
  showArticle: (articleId: string, label?: string) => void;
  answerFlow: (messageId: string, outcome: "fixed" | "not_fixed") => void;
  answerFeedback: (messageId: string, helpful: boolean) => void;
  reset: () => void;
  /** wa.me link with the user's role, question and what they tried. */
  whatsappHref: string;
}

const SupportBotCtx = createContext<SupportBotValue | null>(null);

let seq = 0;
const nextId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

/**
 * Holds the support chat for the whole signed-in session. Mounted above the routes so the
 * conversation survives page changes.
 */
export function SupportBotProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { role: authRole, user, displayName, email } = useAuth();
  const role: HelpRole | null = authRole === "parent" || authRole === "student" ? authRole : null;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastQuestion, setLastQuestion] = useState<string>("");
  const [lastArticleId, setLastArticleId] = useState<string | undefined>(undefined);
  const [triedSteps, setTriedSteps] = useState(0);

  // Live facts for parents: plans, payment methods and each child's access.
  const pricingItems = useAppSelector((s) => s.pricing.items);
  const paymentMethods = useAppSelector((s) => s.platform.paymentMethods);
  const wards = useAppSelector((s) => s.access.wards);
  /** Facts are fetched once, the first time a parent opens the chat. */
  const [factsRequested, setFactsRequested] = useState(false);

  useEffect(() => {
    if (!isOpen || role !== "parent" || factsRequested) return;
    setFactsRequested(true);
    dispatch(fetchPricing({ kind: "subscription" }));
    dispatch(fetchPaymentMethods());
    dispatch(fetchWardAccess());
  }, [isOpen, role, factsRequested, dispatch]);

  const facts: BotFacts = useMemo(() => {
    if (role !== "parent") return {};
    const children: ChildFact[] = (wards ?? []).map((w) => ({
      name: w.name,
      status: w.access?.reason ?? "unknown",
      readOnly: w.access?.mode === "read_only",
      until: w.access?.until ?? null,
      daysLeft: w.daysLeft,
      needsRenewal: w.needsRenewal,
    }));
    return {
      plans: factsRequested ? plansFromPricing(pricingItems ?? []) : null,
      paymentMethods: paymentMethods ? { paystack: paymentMethods.paystack, bankTransfer: paymentMethods.bankTransfer } : null,
      children: factsRequested ? children : null,
    };
  }, [role, factsRequested, pricingItems, paymentMethods, wards]);

  const ctx: BotContext | null = useMemo(
    () => (role ? { role, firstName: (user?.firstName as string | undefined) || displayName.split(" ")[0], facts } : null),
    [role, user, displayName, facts],
  );

  const pushBot = useCallback((reply: BotReply) => {
    if (reply.articleId) setLastArticleId(reply.articleId);
    setMessages((m) => [...m, { id: nextId(), from: "bot", reply }]);
  }, []);

  const ask = useCallback(
    (text: string) => {
      const q = text.trim();
      if (!q || !ctx) return;
      trackFeature("support_bot");
      setLastQuestion(q);
      setTriedSteps(0);
      setMessages((m) => [...m, { id: nextId(), from: "user", text: q }]);
      const reply = respond(q, ctx);
      if (reply.flow) setTriedSteps(1);
      pushBot(reply);
    },
    [ctx, pushBot],
  );

  const showArticle = useCallback(
    (articleId: string, label?: string) => {
      if (!role) return;
      const a = getArticle(articleId, role);
      const title = label ?? a?.title ?? "Help article";
      setLastQuestion(title);
      setTriedSteps(0);
      setMessages((m) => [...m, { id: nextId(), from: "user", text: title }]);
      const reply = respondWithArticle(articleId, role);
      if (reply.flow) setTriedSteps(1);
      pushBot(reply);
      setIsOpen(true);
    },
    [role, pushBot],
  );

  const mark = (id: string, answered: ChatMessage["answered"]) =>
    setMessages((m) => m.map((x) => (x.id === id ? { ...x, answered } : x)));

  const answerFlow = useCallback(
    (messageId: string, outcome: "fixed" | "not_fixed") => {
      if (!role) return;
      const msg = messages.find((x) => x.id === messageId);
      const flow = msg?.reply?.flow;
      if (!flow || msg?.answered) return;
      mark(messageId, outcome);
      setMessages((m) => [...m, { id: nextId(), from: "user", text: outcome === "fixed" ? "That fixed it" : "Still not working" }]);
      const reply = continueFlow(flow.articleId, flow.step, outcome, role);
      if (outcome === "not_fixed" && reply.flow) setTriedSteps(reply.flow.step + 1);
      if (outcome === "not_fixed" && !reply.flow) setTriedSteps(flow.total);
      pushBot(reply);
    },
    [messages, role, pushBot],
  );

  const answerFeedback = useCallback(
    (messageId: string, helpful: boolean) => {
      if (!role) return;
      const msg = messages.find((x) => x.id === messageId);
      if (!msg || msg.answered) return;
      mark(messageId, helpful ? "helpful" : "not_helpful");
      if (helpful) pushBot({ text: ["Glad that helped! Anything else?"] });
      else pushBot(notHelpful(role, msg.reply?.articleId));
    },
    [messages, role, pushBot],
  );

  const reset = useCallback(() => {
    setMessages([]);
    setLastQuestion("");
    setLastArticleId(undefined);
    setTriedSteps(0);
  }, []);

  const whatsappHref = useMemo(() => {
    if (!role) return "";
    const article = lastArticleId ? getArticle(lastArticleId, role) : undefined;
    return handoffLink({
      role,
      name: displayName !== "Account" ? displayName : undefined,
      email,
      page: pathname,
      question: lastQuestion || undefined,
      articleTitle: article?.title,
      triedSteps: article?.kind === "troubleshoot" ? triedSteps : undefined,
    });
  }, [role, displayName, email, pathname, lastQuestion, lastArticleId, triedSteps]);

  const value: SupportBotValue = {
    role,
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen((o) => !o),
    messages,
    ask,
    showArticle,
    answerFlow,
    answerFeedback,
    reset,
    whatsappHref,
  };

  return <SupportBotCtx.Provider value={value}>{children}</SupportBotCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSupportBot = (): SupportBotValue => {
  const v = useContext(SupportBotCtx);
  if (!v) throw new Error("useSupportBot must be used inside <SupportBotProvider>");
  return v;
};
