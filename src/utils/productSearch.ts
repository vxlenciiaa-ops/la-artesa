import type { Product } from "../types/product";

function normalize(text: string) {
  return text.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "").trim();
}

// Una letra extra, ausente, cambiada o dos letras contiguas invertidas.
function near(word: string, term: string) {
  if (term.length < 4 || Math.abs(word.length - term.length) > 1) return false;
  let i = 0;
  while (i < term.length && term[i] === word[i]) i++;
  if (term.length !== word.length) {
    return term.slice(i + Number(term.length > word.length)) ===
      word.slice(i + Number(word.length > term.length));
  }
  return term.slice(i + 1) === word.slice(i + 1) ||
    (term[i] === word[i + 1] && term[i + 1] === word[i] &&
      term.slice(i + 2) === word.slice(i + 2));
}

export function searchProducts(products: Product[], text: string) {
  const query = normalize(text);
  if (!query) return products;
  const terms = query.split(/\s+/);
  const exact: Product[] = [];
  const similar: Product[] = [];
  for (const product of products) {
    const source = normalize([product.name, product.category, product.origin].join(" "));
    if (terms.every(term => source.includes(term))) exact.push(product);
    else {
      const words = source.split(/\s+/);
      if (terms.every(term => source.includes(term) || words.some(word => near(word, term)))) {
        similar.push(product);
      }
    }
  }
  return [...exact, ...similar];
}
