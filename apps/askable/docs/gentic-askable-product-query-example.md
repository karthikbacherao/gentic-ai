# Query Askable Product Profile from gentic.in

Use these endpoints from `gentic.in`:

- `GET https://askable.gentic.in/api/public/products/askable`
- `GET https://askable.gentic.in/api/public/products`

Response shape:

```json
{
  "product": {
    "id": "askable",
    "name": "Askable",
    "subscript": "by Gentic AI",
    "category": "Voice AI Platform",
    "shortDescription": "...",
    "links": { "homepage": "...", "pricing": "...", "contact": "..." },
    "highlights": ["...", "..."],
    "renderBlocks": [{ "type": "hero", "title": "...", "body": "...", "cta": { "label": "...", "href": "..." } }],
    "updatedAt": "..."
  }
}
```

List response shape:

```json
{
  "products": [
    {
      "id": "askable",
      "name": "Askable",
      "subscript": "by Gentic AI",
      "category": "Voice AI Platform",
      "shortDescription": "...",
      "updatedAt": "..."
    }
  ]
}
```

## Example (Next.js server component on gentic.in)

```tsx
async function getAskableProduct() {
  const response = await fetch('https://askable.gentic.in/api/public/products/askable', {
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch Askable product profile');
  }

  return response.json() as Promise<{
    product: {
      name: string;
      subscript: string;
      shortDescription: string;
      links: { homepage: string; pricing: string; contact: string };
      highlights: string[];
    };
  }>;
}

export default async function AskableProductCard() {
  const { product } = await getAskableProduct();

  return (
    <section>
      <h2>
        {product.name} <small>{product.subscript}</small>
      </h2>
      <p>{product.shortDescription}</p>
      <ul>
        {product.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <a href={product.links.homepage}>Explore Askable</a>
    </section>
  );
}
```

## Example (client-side fetch)

```ts
const response = await fetch('https://askable.gentic.in/api/public/products/askable');
const data = await response.json();
console.log(data.product.name, data.product.links.homepage);
```

## Example (listing products)

```ts
const response = await fetch('https://askable.gentic.in/api/public/products', {
  next: { revalidate: 300 },
});

const data = (await response.json()) as {
  products: Array<{
    id: string;
    name: string;
    shortDescription: string;
    links: { homepage: string };
  }>;
};

for (const product of data.products) {
  console.log(product.name, product.links.homepage);
}
```

