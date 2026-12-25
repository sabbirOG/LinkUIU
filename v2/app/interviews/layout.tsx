import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Alumni Stories | LinkedUIU",
  description: "Stories and career advice from United International University (UIU) alumni.",
};

export default function InterviewsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
