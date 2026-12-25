import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use | LinkedUIU",
  description: "The rules for using LinkedUIU, a network run by UIU students and not an official university website.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      intro="These are the rules for using LinkedUIU. By creating an account or using the website, you agree to follow them."
      updated="25 December 2026"
      other={{ name: "Privacy Policy", href: "/privacy" }}
      sections={[
        { heading: "Who runs LinkedUIU", text: "LinkedUIU is owned and led by students of United International University (UIU). It is independent. It is not an official website, service or publication of UIU, and nothing on it is a statement by the university. The UIU name and logo belong to the university and are used here only to show which community this network is for." },
        { heading: "Who can join", text: "You can join if you are a current student or a graduate of UIU. You need a UIU email address, ending in uiu.ac.bd. One person may have one account." },
        { heading: "Your account", points: [
          "Use your real name and your own student ID, department and batch.",
          "Keep your password to yourself. You are responsible for what happens through your account.",
          "Do not pretend to be another person, a teacher, or an office of the university.",
        ] },
        { heading: "How to behave", text: "Treat people as you would on campus. You must not:", points: [
          "harass, threaten, insult or discriminate against anyone;",
          "post false, misleading, obscene or illegal content;",
          "send spam or advertising that people did not ask for;",
          "collect other members' details to use or publish somewhere else;",
          "try to break into, overload or damage the website.",
        ] },
        { heading: "Verification", text: "The student team may check your details and mark your profile as verified. This means only that we believe you studied at UIU. It is not a certificate, and it does not confirm your degree, results or work history. For official degree verification, contact the university." },
        { heading: "Jobs and applications", points: [
          "Only verified alumni can post jobs, and every post must be a real opening.",
          "Use the applications and resumes you receive only to fill that job.",
          "Never ask applicants for money. If someone asks you for money, report the job to us.",
          "We do not check employers, and we are not part of any hiring decision. Please do your own checks before you accept an offer.",
        ] },
        { heading: "Events", text: "Events listed here are shared by the student team and are not official university events unless the listing clearly says so. Please confirm the details with the organiser before you travel." },
        { heading: "What you post", text: "Your content stays yours. By posting it, you allow LinkedUIU to store it and show it to members until you delete it. Post only what you have the right to share." },
        { heading: "Reports and suspension", text: "You can report any post, comment, job or profile. The student team reviews reports, and may remove content or suspend an account that breaks these rules. If you think we made a mistake, contact us and we will look again." },
        { heading: "No guarantees", text: "LinkedUIU is free and run by students in their own time. We try to keep it working and accurate, but we cannot promise that it will always be available, free of errors, or that everything members post is true. As far as the law allows, neither the student team nor UIU is responsible for losses that come from using it." },
        { heading: "Changes and closing", text: "We may change these terms, and we will update the date at the top of this page when we do. If you keep using LinkedUIU after a change, you accept the new terms. You can stop at any time by deleting your account." },
        { heading: "Law", text: "These terms follow the laws of Bangladesh." },
      ]}
    />
  );
}
