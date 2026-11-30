import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Banknote, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { SectionLabel } from "../Shared/index";
import { buildPath, PATHS } from "../../routes/paths";
import { activeRoles, CAREERS_EMAIL, salaryLabel } from "./openRoles";


/** List of open jobs; each card has an Apply link that opens an email. */
const OpenRolesSection: React.FC = () => {
  const roles = activeRoles();
  return (
  <section aria-labelledby="open-roles-title" className="lp-section pt-4">
    <div className="lp-container">
      <div className="text-center">
        <SectionLabel tone="green" dot>We’re hiring</SectionLabel>
        <h2 id="open-roles-title" className="lp-h2 mt-5">Roles you can <span className="lp-gradient-text">apply for today</span></h2>
      </div>

      {roles.length === 0 && (
        <p className="mt-12 text-center lp-muted">
          No open roles right now. Send your CV to{" "}
          <a href={`mailto:${CAREERS_EMAIL}`} className="font-semibold underline">{CAREERS_EMAIL}</a> and we'll keep you in mind.
        </p>
      )}
      <div className="mt-12 grid md:grid-cols-2 gap-6">
        {roles.map((job, i) => (
          <motion.article
            key={job.id}
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 2) * 0.1 }}
            className="group lp-card p-7 flex flex-col h-full"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="lp-h3" style={{ fontSize: "1.5rem" }}>
                  <Link to={buildPath(PATHS.careerRole, { jobId: job.id })} className="hover:underline">{job.title}</Link>
                </h3>
                <p className="text-sm lp-muted mt-1">{job.department}</p>
              </div>
              <span className="lp-label shrink-0">{job.type}</span>
            </div>

            <ul className="mt-5 space-y-2 text-sm lp-muted">
              <li className="flex items-center gap-2"><MapPin size={16} style={{ color: "var(--lp-green-text)" }} /> {job.location.label}</li>
              {job.salary && <li className="flex items-center gap-2"><Banknote size={16} style={{ color: "var(--lp-green-text)" }} /> {salaryLabel(job.salary)}</li>}
            </ul>

            <p className="mt-5 flex-1 lp-muted">{job.description}</p>

            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Perks">
              {job.perks.map((perk) => (
                <li key={perk} className="lp-label lp-label--green" style={{ fontWeight: 500 }}>{perk}</li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={`mailto:${CAREERS_EMAIL}?subject=${encodeURIComponent(`Application: ${job.title}`)}`}
                className="lp-btn lp-btn--dark"
              >
                Apply now <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </a>
              <Link
                to={buildPath(PATHS.careerRole, { jobId: job.id })}
                className="text-sm font-semibold hover:underline"
                aria-label={`Role details: ${job.title}`}
              >
                Role details
              </Link>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  </section>
  );
};

export default OpenRolesSection;
