import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { GlobalProvider } from "@/lib/store";
import { Analytics } from "@vercel/analytics/next";

// The same typeface as www.uiu.ac.bd.
const openSans = Open_Sans({ variable: "--font-open-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "LinkedUIU | UIU Alumni and Student Network",
  description: "A student-led network for United International University (UIU) alumni and students: directory, jobs, events and messages. Not an official UIU website.",
  keywords: [
    "LinkedUIU", 
    "UIU Alumni", 
    "Alumni Connect", 
    "UIU Alumni Community", 
    "United International University Alumni Directory",
    "United International University Alumni Connect",
    "United International University Alumni Community",
    "Professional Network",
    "UIU Career Hub"
  ],
  authors: [{ name: "LinkedUIU" }],
  openGraph: {
    title: "LinkedUIU | UIU Alumni & Student Network",
    description: "A student-led network for United International University (UIU) alumni and students.",
    url: "./",
    siteName: "LinkedUIU",
    images: ["/assets/images/banner.jpg"],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LinkedUIU | UIU Alumni Network",
    description: "A student-led network for United International University (UIU) alumni and students.",
  },
  alternates: {
    // Relative, so every page names itself instead of the home page.
    canonical: "./",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${openSans.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "LinkedUIU",
              "url": SITE_URL,
              "description": "A student-led network and alumni directory for United International University (UIU).",
              "publisher": {
                "@type": "Organization",
                "name": "LinkedUIU",
                "logo": `${SITE_URL}/assets/images/linkuiu_logo.png`
              }
            })
          }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <GlobalProvider>
          {children}
        </GlobalProvider>
        <Analytics />
      </body>
    </html>
  );
}
