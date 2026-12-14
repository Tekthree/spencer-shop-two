"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';

const contactFormSchema = z.object({
  name: z.string().trim().min(1, { message: "Name is required" }).max(120, { message: "Name must be 120 characters or fewer" }),
  email: z.string().trim().email({ message: "Valid email is required" }).max(254, { message: "Email is too long" }),
  subject: z.string().trim().min(1, { message: "Subject is required" }).max(200, { message: "Subject must be 200 characters or fewer" }),
  message: z.string().trim().min(10, { message: "Message must be at least 10 characters" }).max(5000, { message: "Message must be 5,000 characters or fewer" }),
  website: z.string().max(200).optional(),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

export default function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
      website: "",
    }
  });

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setErrorMessage(
          payload?.error || "There was an error submitting your message. Please try again."
        );
        return;
      }

      setIsSuccess(true);
      reset();
    } catch {
      setErrorMessage("There was a network error submitting your message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-16 md:py-24">
      <div className="mb-16 md:mb-24">
        <h1 className="font-serif text-5xl md:text-6xl mb-12 text-[#020312]">GET IN TOUCH</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-24">
          {/* Left Column - Contact Info */}
          <div>
            <p className="text-base leading-relaxed mb-8">
              We&apos;re here as guides on your journey. Whether you seek knowledge about our creations,
              wish to share your experience, or need assistance with your chosen treasures,
              we&apos;re present and attentive.
            </p>

            <div className="space-y-4 text-[#020312]/70">
              <p>For press inquiries, collaboration requests, or questions about an order or artwork, send a note using the contact form.</p>
              <p>I aim to respond to all inquiries within 48 hours during business days.</p>
            </div>

            <div className="w-full h-px bg-[#020312]/10 my-12"></div>

            <div>
              <h2 className="font-serif text-2xl mb-4 text-[#020312]">Check out the FAQs</h2>
              <p className="text-base mb-4 text-[#020312]/80">
                I&apos;ve woven a tapestry of wisdom addressing questions about our offerings,
                the journey of shipments, the cycle of returns, and the spaces between.
              </p>
              <Link
                href="/faq"
                className="inline-block text-base uppercase underline underline-offset-4 hover:text-[#020312]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312]"
              >
                VISIT THE FAQS
              </Link>
            </div>
          </div>

          {/* Right Column - Contact Form */}
          <div>
            <h2 className="text-2xl font-serif mb-6 text-[#020312]">Send a Message</h2>
            <p className="text-base mb-8 text-[#020312]/80">
              Our contact vessel offers the clearest pathway for connection.
              Please infuse the form below with your essence, and we&apos;ll respond as the moments unfold.
            </p>

            {isSuccess ? (
              <div
                role="status"
                aria-live="polite"
                className="bg-[#F6F4F0] border border-[#020312]/20 p-8 mb-8"
              >
                <p className="font-serif text-2xl text-[#020312] mb-2">Thank you for your message.</p>
                <p className="text-sm text-[#020312]/75 mb-6">
                  Your inquiry has been delivered and I&apos;ll get back to you soon.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSuccess(false)}
                  className="text-xs uppercase tracking-[0.15em] text-[#020312] underline underline-offset-4 hover:text-[#020312]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312]"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
                {errorMessage && (
                  <div role="alert" className="bg-red-50 border border-red-300 p-4">
                    <p className="text-sm text-red-900">{errorMessage}</p>
                  </div>
                )}

                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register("website")}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs uppercase tracking-[0.15em] text-[#020312]/75 mb-2"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "contact-name-error" : undefined}
                    placeholder="Spencer Collector"
                    {...register("name")}
                    className={`w-full border ${errors.name ? 'border-red-500' : 'border-[#020312]/20'} p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312] bg-[#F6F4F0] text-[#020312]`}
                  />
                  {errors.name && (
                    <p id="contact-name-error" className="mt-1.5 text-sm text-red-700">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs uppercase tracking-[0.15em] text-[#020312]/75 mb-2"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "contact-email-error" : undefined}
                    placeholder="you@example.com"
                    {...register("email")}
                    className={`w-full border ${errors.email ? 'border-red-500' : 'border-[#020312]/20'} p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312] bg-[#F6F4F0] text-[#020312]`}
                  />
                  {errors.email && (
                    <p id="contact-email-error" className="mt-1.5 text-sm text-red-700">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs uppercase tracking-[0.15em] text-[#020312]/75 mb-2"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                    placeholder="Question about an edition or order"
                    {...register("subject")}
                    className={`w-full border ${errors.subject ? 'border-red-500' : 'border-[#020312]/20'} p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312] bg-[#F6F4F0] text-[#020312]`}
                  />
                  {errors.subject && (
                    <p id="contact-subject-error" className="mt-1.5 text-sm text-red-700">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs uppercase tracking-[0.15em] text-[#020312]/75 mb-2"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={6}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? "contact-message-error" : undefined}
                    placeholder="How can we help?"
                    {...register("message")}
                    className={`w-full border ${errors.message ? 'border-red-500' : 'border-[#020312]/20'} p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#020312] bg-[#F6F4F0] text-[#020312]`}
                  />
                  {errors.message && (
                    <p id="contact-message-error" className="mt-1.5 text-sm text-red-700">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#000000] text-white py-4 px-8 w-full md:w-auto hover:bg-[#020312] transition-colors disabled:opacity-70 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#020312]"
                >
                  {isSubmitting ? "SENDING..." : "SEND MESSAGE"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
