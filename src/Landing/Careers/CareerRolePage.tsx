import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Banknote, Briefcase, CalendarClock, MapPin } from "lucide-react";
import { SectionLabel } from "../Shared/index";
import { PATHS } from "../../routes/paths";
import { activeRoles, CAREERS_EMAIL, salaryLabel } from "./openRoles";

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

/**
 * One open role, at /careers/:jobId. Google shows job listings in search only from a page
 * about a single role, so each role gets its own page (with JobPosting structured data).
 */
const CareerRolePage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const role = activeRoles().find((r) => r.id === jobId);

  if (!role) {
    return (
      <main className="lp-section">
        <div className="lp-container max-w-3xl text-center">
          <h1 className="lp-h2">This role is no longer open</h1>
          <p className="lp-lead mt-4">It may have been filled. Take a look at the roles we're hiring for now.</p>
          <Link to={PATHS.careers} className="lp-btn lp-btn--dark mt-8">
            See open roles <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const apply = `mailto:${CAREERS_EMAIL}?subject=${encodeURIComponent(`Application: ${role.title}`)}`;

  return (
    <main className="lp-section pt-8">
      <div className="lp-container max-w-3xl">
        <nav aria-label="Breadcrumb" className="text-sm lp-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to={PATHS.home} className="hover:underline">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to={PATHS.careers} className="hover:underline">Careers</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-[var(--lp-ink)]">{role.title}</li>
          </ol>
        </nav>

        <article className="lp-card p-7 sm:p-10 mt-6">
          <header>
            <SectionLabel tone="green" dot>{role.department}</SectionLabel>
            <h1 className="lp-h2 mt-5">{role.title}</h1>
            <ul className="mt-6 grid sm:grid-cols-2 gap-3 text-sm lp-muted">
              <li className="flex items-center gap-2"><MapPin size={16} style={{ color: "var(--lp-green-text)" }} /> {role.location.label}</li>
              <li className="flex items-center gap-2"><Briefcase size={16} style={{ color: "var(--lp-green-text)" }} /> {role.type}</li>
              {role.salary && (
                <li className="flex items-center gap-2"><Banknote size={16} style={{ color: "var(--lp-green-text)" }} /> {salaryLabel(role.salary)}</li>
              )}
              <li className="flex items-center gap-2">
                <CalendarClock size={16} style={{ color: "var(--lp-green-text)" }} />
                Apply by <time dateTime={role.validThrough}>{longDate(role.validThrough)}</time>
              </li>
            </ul>
          </header>

          <section aria-labelledby="role-about" className="mt-8">
            <h2 id="role-about" className="text-xl font-semibold">About the role</h2>
            <p className="mt-3 lp-muted leading-relaxed">{role.description}</p>
          </section>

          {role.perks.length > 0 && (
            <section aria-labelledby="role-perks" className="mt-8">
              <h2 id="role-perks" className="text-xl font-semibold">Perks</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {role.perks.map((perk) => (
                  <li key={perk} className="lp-label lp-label--green" style={{ fontWeight: 500 }}>{perk}</li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="role-apply" className="mt-8">
            <h2 id="role-apply" className="text-xl font-semibold">How to apply</h2>
            <p className="mt-3 lp-muted">
              Email your CV and a short note about why you'd like to join us to{" "}
              <a href={apply} className="font-semibold underline">{CAREERS_EMAIL}</a>.
            </p>
            <a href={apply} className="lp-btn lp-btn--dark mt-6">
              Apply now <ArrowRight size={16} />
            </a>
          </section>
        </article>

        <Link to={PATHS.careers} className="inline-flex items-center gap-2 mt-8 text-sm font-semibold hover:underline">
          <ArrowLeft size={16} /> All open roles
        </Link>
      </div>
    </main>
  );
};

export default CareerRolePage;
