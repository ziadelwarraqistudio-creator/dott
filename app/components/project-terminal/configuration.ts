export const products = [
  { id: "website", title: "Website Development", icon: "web", description: "A polished website for your business." },
  { id: "application", title: "Web Application", icon: "app", description: "An interactive tool people use online." },
  { id: "software", title: "Custom Software", icon: "code", description: "Software built around your workflow." },
  { id: "commerce", title: "E-commerce Store", icon: "commerce", description: "An online shop to sell your products." },
  { id: "design", title: "UI/UX Design", icon: "design", description: "Clear, intuitive digital experiences." },
  { id: "api", title: "API Integration", icon: "api", description: "Connect the systems your business uses." },
] as const;

export type ProductId = typeof products[number]["id"];
export type Configuration = {
  name: string;
  phone: string;
  products: ProductId[];
  description: string;
};

export function normalizePhone(value: string) {
  const digits = value.trim().replace(/[٠-٩۰-۹]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  }).replace(/[\s()\-]/g, "");
  const local = digits.replace(/^(?:\+20|0020|20)/, "0");
  return /^01[0125]\d{8}$/.test(local) ? local : null;
}

export function validateConfiguration(input: Configuration) {
  const errors: Partial<Record<keyof Configuration, string>> = {};
  if (input.name.trim().length < 2 || input.name.trim().length > 100) errors.name = "Enter your full name using 2–100 characters.";
  if (!normalizePhone(input.phone)) errors.phone = "Enter a valid Egyptian mobile number, such as 010 1234 5678.";
  if (!input.products.length || input.products.some((id) => !products.some((product) => product.id === id))) {
    errors.products = "Choose at least one service to continue.";
  }
  if (input.description.length > 3000) errors.description = "Keep your description under 3,000 characters.";
  return errors;
}

export function productNames(ids: ProductId[]) {
  return products.filter((product) => ids.includes(product.id)).map((product) => product.title);
}
