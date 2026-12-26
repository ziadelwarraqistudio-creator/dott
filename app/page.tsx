import { SiteContent } from "./components/site-content";

export default function Home() {
  const linkedin = process.env.LINKEDIN_URL || "https://www.linkedin.com/search/results/companies/?keywords=Dott%20Technology";
  const github = process.env.GITHUB_URL || "https://github.com/search?q=Dott+Technology&type=organizations";
  return <SiteContent linkedin={linkedin} github={github} />;
}
