import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recover Password | LinkedUIU Alumni Connect",
  description: "Request a password recovery link for your LinkedUIU account.",
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
