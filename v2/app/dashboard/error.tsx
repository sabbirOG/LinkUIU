"use client";

import { useEffect } from "react";
import StatusPanel from "@/components/StatusPanel";

export default function ErrorPage({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <StatusPanel
      title="Something Went Wrong"
      message="This page ran into a problem. Your data is safe. Please try again."
      onRetry={unstable_retry}
      href="/"
      action="Go Home"
    />
  );
}
