import React from "react";
import SubjectsHeroSection from "./SubjectsHeroSection";
import SubjectsGridSection from "./SubjectsGridSection";
import LiveSubjectsSection from "./LiveSubjectsSection";
import SubjectsTrustSection from "./SubjectsTrustSection";

/**
 * Public overview of the subjects Yare Height teaches: the live list of active subjects from
 * the database, then the subject groups (which also stand in if the live list can't load).
 */
const SubjectsOverviewPage: React.FC = () => (
  <main>
    <SubjectsHeroSection />
    <LiveSubjectsSection />
    <SubjectsGridSection />
    <SubjectsTrustSection />
  </main>
);

export default SubjectsOverviewPage;
