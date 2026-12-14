import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/artwork/product-card';
import JsonLd, { breadcrumbJsonLd } from '@/components/shared/json-ld';
import sql from '@/lib/db/client';
import { generateMetadata } from './metadata';

export { generateMetadata };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CollectionRecord {
  id: string;
  name: string;
  description: string | null;
  cover_image: string | null;
}

interface ArtworkRecord {
  id: string;
  slug: string;
  title: string;
  year: number;
  medium: string;
  images: Array<{ url?: string; alt?: string; type?: string } | string> | string | null;
  collection_id: string | null;
  sizes?: { size: string; price: number; edition_limit: number; editions_sold: number }[] | null;
}

function normalizeImages(
  images: ArtworkRecord['images'],
  title: string,
): { url: string; alt: string; type?: string }[] {
  if (Array.isArray(images)) {
    const mapped = images
      .map((img) => {
        if (typeof img === 'string') return { url: img, alt: title };
        if (img && typeof img === 'object' && img.url) {
          return { url: img.url, alt: img.alt || title, type: img.type };
        }
        return null;
      })
      .filter((item): item is { url: string; alt: string; type?: string } => Boolean(item));
    if (mapped.length > 0) return mapped;
  } else if (typeof images === 'string' && images) {
    return [{ url: images, alt: title }];
  }
  return [{ url: '/images/og-image.jpg', alt: title }];
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const collections = (await sql`
    SELECT id, name, description, cover_image
    FROM collections
    WHERE id = ${id}
    LIMIT 1
  `) as CollectionRecord[];

  const collection = collections[0];
  if (!collection) {
    notFound();
  }

  const artworks = (await sql`
    SELECT id, slug, title, year, medium, images, collection_id, sizes
    FROM artworks
    WHERE collection_id = ${id} AND is_hidden = FALSE
    ORDER BY created_at DESC
  `) as ArtworkRecord[];

  const breadcrumbItems = [
    { name: 'Home', url: '/' },
    { name: 'Shop', url: '/shop' },
    { name: collection.name, url: `/collections/${collection.id}` },
  ];

  return (
    <>
      <JsonLd id={`breadcrumb-collection-${collection.id}`} data={breadcrumbJsonLd(breadcrumbItems)} />
      <main className="container mx-auto px-4 py-12 md:py-24 max-w-[1440px] bg-[#F6F4F0]">
        <nav aria-label="Breadcrumb" className="mb-8 text-xs uppercase tracking-[0.15em] text-[#020312]/60">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link
                href="/shop"
                className="hover:text-[#020312] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312]"
              >
                All Prints
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#020312]" aria-current="page">
              {collection.name}
            </li>
          </ol>
        </nav>

        <div className="mb-16 border-b border-[#020312]/10 pb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#020312]/40 mb-4">Collection</p>
          <h1 className="font-serif text-5xl md:text-7xl text-[#020312] tracking-tight">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="text-[#020312]/70 mt-6 max-w-2xl text-sm md:text-base leading-relaxed">
              {collection.description}
            </p>
          )}
        </div>

        {artworks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-16">
            {artworks.map((artwork) => (
              <div key={artwork.id} className="artwork-item">
                <ProductCard
                  slug={artwork.slug}
                  title={artwork.title}
                  images={normalizeImages(artwork.images, artwork.title)}
                  price={artwork.sizes && artwork.sizes.length > 0 ? artwork.sizes[0].price : undefined}
                  className="h-full"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-[#020312]/15 p-8 md:p-12 max-w-xl">
            <h2 className="font-serif text-2xl text-[#020312] mb-3">No pieces currently listed</h2>
            <p className="text-sm text-[#020312]/70 leading-relaxed mb-6">
              New works in {collection.name} are released in limited runs. Browse all currently available limited edition prints in the shop.
            </p>
            <Link
              href="/shop"
              className="inline-block bg-[#000000] text-white py-3.5 px-7 text-xs uppercase tracking-[0.15em] hover:bg-[#020312] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#020312]"
            >
              Browse Available Prints
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
