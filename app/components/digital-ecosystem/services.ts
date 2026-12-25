export const services = [
  { title: "Website Development", description: "High-performance websites designed to make an impact." },
  { title: "Web Applications", description: "Powerful applications built for modern business needs." },
  { title: "Custom Software Development", description: "Tailored software engineered around your business." },
  { title: "UI/UX Design", description: "Intuitive interfaces crafted around exceptional user experiences." },
  { title: "E-commerce Development", description: "Scalable digital commerce experiences built to convert." },
  { title: "API Integration", description: "Seamless connections between systems, platforms, and services." },
] as const;

export const serviceNumber = (index: number) => String(index + 1).padStart(2, "0");
