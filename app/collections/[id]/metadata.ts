import { Metadata } from 'next';
import sql from '@/lib/db/client';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.spencergreyart.com').replace(/\/$/, '');

  if (!UUID_PATTERN.test(id)) {
    return {
      title: 'Collection Not Found',
      description: 'The requested collection could not be found.',
    };
  }

  try {
    const rows = (await sql`
      SELECT name, description
      FROM collections
      WHERE id = ${id}
      LIMIT 1
    `) as { name: string; description: string | null }[];

    const collection = rows[0];

    if (!collection) {
      return {
        title: 'Collection Not Found',
        description: 'The requested collection could not be found.',
      };
    }

    const description = collection.description
      ? collection.description.substring(0, 160) + (collection.description.length > 160 ? '...' : '')
      : `Explore the ${collection.name} collection by Spencer Grey, featuring limited edition fine art prints.`;

    const keywords = [
      'Spencer Grey',
      'fine art',
      'limited edition prints',
      collection.name,
      'art collection',
      'art prints',
      'contemporary art',
    ].filter(Boolean);

    return {
      title: `${collection.name} Collection | Spencer Grey Art`,
      description,
      keywords,
      openGraph: {
        title: `${collection.name} Collection | Spencer Grey Art`,
        description,
        url: `${baseUrl}/collections/${id}`,
        siteName: 'Spencer Grey Art',
        images: [
          {
            url: `${baseUrl}/images/og-image.jpg`,
            width: 1200,
            height: 630,
            alt: `${collection.name} Collection - Spencer Grey Art`,
          },
        ],
        locale: 'en_US',
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${collection.name} Collection | Spencer Grey Art`,
        description,
        images: [`${baseUrl}/images/og-image.jpg`],
        creator: '@spencergreyart',
      },
      alternates: {
        canonical: `${baseUrl}/collections/${id}`,
      },
    };
  } catch (error) {
    console.error('Error generating collection metadata:', error);

    return {
      title: 'Collection | Spencer Grey Art',
      description: 'Explore art collections by Spencer Grey featuring limited edition fine art prints.',
    };
  }
}
