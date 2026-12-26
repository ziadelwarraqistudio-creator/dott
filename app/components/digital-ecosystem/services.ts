export const services = [
  { title: "service.website", description: "service.websiteDescription" },
  { title: "service.application", description: "service.applicationDescription" },
  { title: "service.software", description: "service.softwareDescription" },
  { title: "service.design", description: "service.designDescription" },
  { title: "service.commerce", description: "service.commerceDescription" },
  { title: "service.api", description: "service.apiDescription" },
] as const;

export const serviceNumber = (index: number) => String(index + 1).padStart(2, "0");
