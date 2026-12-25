import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy | LinkedUIU",
  description: "What LinkedUIU stores about members, who can see it, and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro="What we store about you, who can see it, and how you can remove it."
      updated="December 2026"
      sections={[
        { heading: "What we store", text: "The details you enter when you join (name, email, student ID, department and batch), what you add to your profile, and what you do on LinkedUIU: posts, comments, messages, connections, saved items, event registrations and job applications, including any resume you attach. If the app fails, we record the error and the page it happened on, without your name." },
        { heading: "Who can see your profile", text: "Only signed-in members can see your name, department, batch, role, company, location, bio and the rest of your public profile. Your email, phone number and student ID are not shown to other members. Alumni office staff can see your email and student ID so they can confirm who you are." },
        { heading: "Messages and job applications", text: "Only you and the person you are writing to can open your conversation on LinkedUIU. Your application and resume can be opened by you and by the person who posted the job. Messages are encrypted while they travel, but they are not end-to-end encrypted." },
        { heading: "Where your data is kept", text: "LinkedUIU runs on Supabase, which stores the data, and Vercel, which delivers the website and counts page visits. We do not sell your data or share it with advertisers." },
        { heading: "Deleting your data", text: "Open your profile, choose the menu, then Delete Account. This permanently removes your profile, posts, messages, applications and files. Copies in backups disappear as those backups expire." },
      ]}
    />
  );
}
