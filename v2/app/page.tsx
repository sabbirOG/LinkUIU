import Landing from "@/components/home/Landing";
import { getHomeFacts } from "@/lib/home";

// Rebuilt at most every five minutes and served from the CDN, so a crowd never reaches the database.
export const revalidate = 300;

export default async function HomePage() {
  return <Landing facts={await getHomeFacts()} />;
}
