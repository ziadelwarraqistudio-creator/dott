import Image from "next/image";

type IconName = "arrow-up" | "arrow-right" | "down" | "web" | "app" | "code" | "design" | "commerce" | "api";

export function Brand() {
  return (
    <span className="brand">
      <Image src="/dott-logo.png" alt="Dott Technology" width={1200} height={375} unoptimized />
    </span>
  );
}

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    "arrow-up": <><path d="M6 18 18 6M7 6h11v11" /></>,
    "arrow-right": <><path d="M4 12h15m-6-6 6 6-6 6" /></>,
    down: <><path d="M12 4v15m-6-6 6 6 6-6" /></>,
    web: <><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 8h18M6 6h.1m2.9 0h.1M8 13l-2 2 2 2m8-4 2 2-2 2"/></>,
    app: <><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="14" y="3" width="7" height="8" rx="1"/><rect x="3" y="14" width="8" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    code: <><path d="m8 6-5 6 5 6m8-12 5 6-5 6m-3-15-2 18"/></>,
    design: <><circle cx="12" cy="12" r="8"/><path d="M12 2v20M2 12h20M6.3 6.3l11.4 11.4m0-11.4L6.3 17.7"/></>,
    commerce: <><path d="M3 5h3l2.5 11h10l2-8H7m3 11h.1m7.5 0h.1"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
    api: <><rect x="2" y="8" width="6" height="8" rx="1"/><rect x="16" y="8" width="6" height="8" rx="1"/><path d="M8 12h8m-5-4 3 4-3 4"/></>,
  };
  const directional = name === "arrow-right" || name === "arrow-up" ? "directional-icon" : "";
  return <svg className={`${className} ${directional}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export type Service = { title: string; icon: IconName; description: string };
