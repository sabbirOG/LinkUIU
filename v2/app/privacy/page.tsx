import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | LinkedUIU",
  description: "What the student-run LinkedUIU network stores about members, who can see it, and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This page explains what LinkedUIU stores about you, why we need it, who can see it, and how you can change or delete it."
      updated="25 December 2026"
      other={{ name: "Terms of Use", href: "/terms" }}
      sections={[
        { heading: "Who we are", text: "LinkedUIU is run by a team of students of United International University (UIU). In this policy, \"we\" means that student team. We are not a department or office of the university, we have no access to its student records, and we do not send your data to it." },
        { heading: "What we store", text: "We store only what you give us and what you do on LinkedUIU:", points: [
          "Account details: your name, email address, student ID, department, batch, and whether you are a student or an alumnus.",
          "Profile details you choose to add: photo, job, company, location, biography, skills, experience, education, achievements and links.",
          "Your activity: posts, comments, messages, connections, saved items, event registrations and reports you send us.",
          "Job applications: your cover letter and any resume you attach.",
          "Errors: if the app fails, the error and the type of page it happened on, without your name. We delete these after about 30 days.",
        ] },
        { heading: "If you sign in with Google", text: "Google shares your name and email address with us so we can create your account. We never see your Google password, and we do not post anything to your Google account." },
        { heading: "How we use it", points: [
          "To show your profile to other members and help people find you.",
          "To deliver messages, job applications, event registrations and notifications.",
          "To confirm that people who say they are UIU alumni really are.",
          "To deal with reports, stop abuse and fix problems.",
        ] },
        { heading: "Who can see it", points: [
          "Signed-in members can see your public profile, your posts and your comments. People who are not signed in cannot.",
          "Your email address, phone number and student ID are not shown to other members.",
          "The student administrators can see your email address and student ID, so they can check who you are.",
          "Your resume and cover letter can be opened by the person who posted the job you applied for.",
          "Your messages are shown only to you and the person you are writing to. They are encrypted while they travel, but they are not end-to-end encrypted, so please do not send passwords or bank details.",
        ] },
        { heading: "Who helps us run it", text: "LinkedUIU uses Supabase to store data and handle sign-in, and Vercel to deliver the website and count visits. Their servers may be outside Bangladesh. We do not sell your data, and we do not share it with advertisers." },
        { heading: "What we keep in your browser", text: "We keep a sign-in token in your browser so you stay signed in. Signing out removes it. We do not use advertising cookies." },
        { heading: "How we protect it", text: "The database checks every request, so each member can reach only what they are allowed to see. Resumes are kept private and open through links that expire after a few minutes. No website can promise perfect security, so please use a password that you do not use anywhere else." },
        { heading: "Your choices", points: [
          "See and change your profile at any time from the My Profile page.",
          "Remove a post or a connection whenever you like.",
          "Delete your account from the menu on your profile. This permanently removes your profile, posts, messages, applications and files. Copies in backups, if there are any, disappear as those backups expire.",
        ] },
        { heading: "Changes to this policy", text: "If we change this policy, we will update the date at the top of this page. If the change affects how we use your data, we will also tell members on LinkedUIU." },
      ]}
    />
  );
}
