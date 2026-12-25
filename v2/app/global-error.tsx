"use client";

import "./globals.css";
import { useEffect } from "react";
import StatusPanel from "@/components/StatusPanel";
import { reportError } from "@/lib/errors";

export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <title>Something went wrong | LinkedUIU</title>
        <StatusPanel title="Something Went Wrong" message="LinkedUIU ran into a problem. Please try again." onRetry={unstable_retry} />
      </body>
    </html>
  );
}
