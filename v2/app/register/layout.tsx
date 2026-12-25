import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register | Join the UIU Alumni Community",
  description: "Create your LinkedUIU account and join UIU alumni and students on a network run by students.",
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
