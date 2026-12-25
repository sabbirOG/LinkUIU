// Builds the stories ahead of time so they are served from the CDN; any other id is a real 404.
export const dynamicParams = false;
export const generateStaticParams = () => [{ id: "1" }, { id: "2" }, { id: "3" }];

export default function InterviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
