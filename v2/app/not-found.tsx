import StatusPanel from "@/components/StatusPanel";

export default function NotFound() {
  return <StatusPanel title="Page Not Found" message="The page you are looking for does not exist or has moved." href="/" action="Go Home" />;
}
