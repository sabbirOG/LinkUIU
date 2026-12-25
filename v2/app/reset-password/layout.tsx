import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Password | LinkedUIU Alumni Connect",
  description: "Choose a new password for your LinkedUIU account.",
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
