import { notFound, permanentRedirect } from 'next/navigation';

import ArtworkDetailClient from './artwork-detail-client';
import { generateArtworkMetadata } from './metadata';
import JsonLd, { breadcrumbJsonLd, productJsonLd } from '@/components/shared/json-ld';
import sql from '@/lib/db/client';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface SizeOption {
  size: string;
  price: number;
  edition_limit: number;
  editions_sold: number;
}

interface ArtworkImage {
  url: string;
  alt: string;
}

interface ArtworkRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  year: number;
  medium: string;
  collection_id: string | null;
  collection_name?: string | null;
  featured: boolean;
  is_hidden: boolean;
  images: Array<{ url?: string; alt?: string } | string> | string | null;
  sizes: SizeOption[] | null;
  created_at: string;
  collections?: {
    name?: string | null;
  } | null;
}

interface ArtworkData {
  id: string;
  slug: string;
  title: string;
  description: string;
  year: number;
  medium: string;
  collection_id: string | null;
  collection_name?: string;
  featured: boolean;
  is_hidden: boolean;
  images: ArtworkImage[];
  sizes: SizeOption[];
  created_at: string;
}

async function fetchArtworkBySlug(
  slug: string,
): Promise<{ artwork: ArtworkData | null; redirectSlug: string | null; error: string | null }> {
  try {
    const rows = await sql`
      SELECT a.*, c.name AS collection_name
      FROM artworks a
      LEFT JOIN collections c ON c.id = a.collection_id
      WHERE a.slug = ${slug}
      LIMIT 1
    `;

    if (!rows || rows.length === 0) {
      if (UUID_PATTERN.test(slug)) {
        const byId = (await sql`
          SELECT slug, is_hidden
          FROM artworks
          WHERE id = ${slug}
          LIMIT 1
        `) as { slug: string | null; is_hidden: boolean }[];
        if (byId[0]?.slug && !byId[0].is_hidden && byId[0].slug !== slug) {
          return { artwork: null, redirectSlug: byId[0].slug, error: null };
        }
      }
      return { artwork: null, redirectSlug: null, error: null };
    }

    const record = rows[0] as ArtworkRecord;

    const formattedImages: ArtworkImage[] = [];

    if (Array.isArray(record.images)) {
      record.images.forEach((image) => {
        if (typeof image === 'string') {
          formattedImages.push({ url: image, alt: record.title });
        } else if (image && typeof image === 'object') {
          formattedImages.push({
            url: image.url ?? '',
            alt: image.alt ?? record.title,
          });
        }
      });
    } else if (typeof record.images === 'string') {
      formattedImages.push({ url: record.images, alt: record.title });
    }

    const sanitizedImages = formattedImages.filter((image) => Boolean(image.url));

    if (sanitizedImages.length === 0) {
      sanitizedImages.push({ url: '/images/og-image.jpg', alt: record.title });
    }

    const formattedArtwork: ArtworkData = {
      id: record.id,
      slug: record.slug,
      title: record.title,
      description: record.description,
      year: record.year,
      medium: record.medium,
      collection_id: record.collection_id,
      collection_name: record.collection_name ?? undefined,
      featured: record.featured,
      is_hidden: record.is_hidden,
      images: sanitizedImages,
      sizes: record.sizes || [],
      created_at: record.created_at,
    };

    return { artwork: formattedArtwork, redirectSlug: null, error: null };
  } catch (err) {
    console.error('Unexpected error fetching artwork', err);
    return { artwork: null, redirectSlug: null, error: 'Unexpected error loading artwork.' };
  }
}

interface ArtworkPageProps {
  params: Promise<{ slug: string }>;
}

export const generateMetadata = generateArtworkMetadata;

export default async function ArtworkDetailPage({ params }: ArtworkPageProps) {
  const { slug } = await params;
  const { artwork, redirectSlug, error } = await fetchArtworkBySlug(slug);

  if (redirectSlug) {
    permanentRedirect(`/artwork/${redirectSlug}`);
  }

  if (!artwork && !error) {
    notFound();
  }

  const breadcrumbItems = artwork
    ? [
        { name: 'Home', url: '/' },
        { name: 'Shop', url: '/shop' },
        { name: artwork.title, url: `/artwork/${artwork.slug}` },
      ]
    : [];

  return (
    <>
      {artwork && !artwork.is_hidden && (
        <>
          <JsonLd id={`product-${artwork.slug}`} data={productJsonLd(artwork)} />
          <JsonLd id={`breadcrumb-${artwork.slug}`} data={breadcrumbJsonLd(breadcrumbItems)} />
        </>
      )}
      <ArtworkDetailClient artwork={artwork} error={error} />
    </>
  );
}
