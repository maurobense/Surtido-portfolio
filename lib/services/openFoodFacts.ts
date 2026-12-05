export interface OpenFoodFactsSuggestion {
  name: string;
  brand: string | null;
}

/** Busca un producto por código de barras en OpenFoodFacts, para sugerir nombre cuando no lo tenemos enseñado. */
export async function lookupOpenFoodFacts(barcode: string): Promise<OpenFoodFactsSuggestion | null> {
  try {
    const contact = process.env.OPENFOODFACTS_CONTACT_EMAIL?.trim() || "https://github.com/maurobense/Surtido-portfolio";
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`, {
      headers: { "User-Agent": `Surtido/1.0 (${contact})` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.status !== 1 || !data.product) return null;
    const name: string | undefined =
      data.product.product_name_es || data.product.product_name || data.product.generic_name_es || data.product.generic_name;
    if (!name) return null;
    return { name, brand: data.product.brands ?? null };
  } catch (err) {
    console.error("[lookupOpenFoodFacts] failed for", barcode, err);
    return null;
  }
}
