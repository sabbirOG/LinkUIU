import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms | LinkedUIU",
  description: "The rules for using LinkedUIU.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      intro="The rules that keep LinkedUIU useful and safe for everyone at UIU."
      updated="December 2026"
      sections={[
        { heading: "Who can join", text: "LinkedUIU is for alumni and current students of United International University. Use your real name and your own student ID, and keep one account." },
        { heading: "How to behave", text: "Be respectful and professional. Do not harass anyone, post false or misleading information, send spam, or collect other members' details for use elsewhere." },
        { heading: "Jobs", text: "Only alumni verified by the alumni office can post jobs. Post real openings, and use the applications and resumes you receive only to fill that job. LinkedUIU does not check employers and is not part of any hiring decision." },
        { heading: "Reports and suspension", text: "Members can report posts, comments, jobs and profiles. The alumni office reviews reports and may remove content or suspend an account that breaks these rules, including one that pretends to be someone else." },
        { heading: "Your content", text: "What you post stays yours. You allow LinkedUIU to show it to other members until you delete it." },
      ]}
    />
  );
}
