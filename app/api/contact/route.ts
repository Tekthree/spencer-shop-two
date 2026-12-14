import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit } from '@/lib/security/rate-limit';
import { sendContactInquiryEmail } from '@/lib/email/email-service';
import { reportOperationalError } from '@/lib/operations/report';

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
};

const contactRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(120, 'Name must be 120 characters or fewer')
    .refine((value) => !/[\r\n]/.test(value), 'Name contains invalid characters'),
  email: z
    .string()
    .trim()
    .email('Valid email is required')
    .max(254, 'Email must be 254 characters or fewer')
    .refine((value) => !/[\r\n]/.test(value), 'Email contains invalid characters'),
  subject: z
    .string()
    .trim()
    .min(1, 'Subject is required')
    .max(200, 'Subject must be 200 characters or fewer')
    .refine((value) => !/[\r\n]/.test(value), 'Subject contains invalid characters'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(5000, 'Message must be 5,000 characters or fewer'),
  website: z.string().max(200).optional().default(''),
});

function isTrustedPublicOrigin(request: NextRequest) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) {
    return false;
  }

  const origin = request.headers.get('origin');
  if (!origin) return true;

  const allowedOrigins = new Set([
    'https://www.spencergreyart.com',
    'https://spencergreyart.com',
    'https://spencer-shop-two.vercel.app',
  ]);

  if (process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV !== 'production') {
    allowedOrigins.add(request.nextUrl.origin);
    const host = request.headers.get('host');
    if (host) {
      allowedOrigins.add(`${request.nextUrl.protocol}//${host}`);
    }
  }

  for (const envUrl of [process.env.NEXT_PUBLIC_APP_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (envUrl) {
      try {
        allowedOrigins.add(new URL(envUrl).origin);
      } catch {
        // Ignore malformed optional URL config.
      }
    }
  }

  return allowedOrigins.has(origin);
}

export async function POST(request: NextRequest) {
  if (!isTrustedPublicOrigin(request)) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const rateLimited = await enforceRateLimit(request, 'contact-submit', 5, 600);
    if (rateLimited) return rateLimited;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = contactRequestSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Please check the form fields and try again.';
      return NextResponse.json(
        { error: firstIssue },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const { name, email, subject, message, website } = parsed.data;

    // Silently discard automated honeypot submissions without burning email quota.
    if (website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
    }

    await sendContactInquiryEmail({
      inquiryId: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      submittedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    try {
      await reportOperationalError({
        source: 'contact-form',
        message: 'Contact form email delivery failed',
        error,
      });
    } catch {
      // Do not block user response if operational reporting also fails.
    }

    return NextResponse.json(
      { error: 'Unable to send your message right now. Please try again shortly.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
