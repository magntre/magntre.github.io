export interface Source {
  repo: string;
  folder: string;
  mount: string;
  product: string;
  label: string;
}

export function sidebarByProduct(sources: Source[]) {
  const products = [...new Set(sources.map((source) => source.product))];
  return products.map((product) => ({
    label: product,
    items: sources
      .filter((source) => source.product === product)
      .map((source) => ({ label: source.label, items: [{ autogenerate: { directory: source.mount } }] })),
  }));
}
