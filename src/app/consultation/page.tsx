import type { Metadata } from "next";
import { ConsultFinalCta } from "@/components/consultation/ConsultFinalCta";
import { ConsultHero } from "@/components/consultation/ConsultHero";
import { HowItWorks } from "@/components/consultation/HowItWorks";
import { WhatYouGet } from "@/components/consultation/WhatYouGet";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RegisterJump } from "@/components/RegisterJump";
import { Faq } from "@/components/sections/Faq";
import { Learn } from "@/components/sections/Learn";
import { Problems } from "@/components/sections/Problems";
import { Register } from "@/components/sections/Register";
import { Testimonials } from "@/components/sections/Testimonials";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import { eventConfig } from "@/config/event";
import { consultationFaqs, offers, offerPriceLabel } from "@/config/offers";

const offer = offers.consultation;
const price = offerPriceLabel(offer);
const title = `${offer.name} – ${price} | ${eventConfig.organiser}`;
const description = `A private 60-minute online consultation for business owners: find your biggest growth bottleneck and leave with practical next steps. Book for ${price}.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/consultation" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/consultation",
    siteName: eventConfig.organiser,
    title: `${offer.name} – Book for ${price}`,
    description,
  },
  twitter: { card: "summary_large_image", title: `${offer.name} – Book for ${price}`, description },
};

export default function ConsultationPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: offer.name,
        provider: { "@type": "Organization", name: eventConfig.organiser },
        areaServed: "IN",
        offers: { "@type": "Offer", price: offer.priceInr, priceCurrency: offer.currency },
      },
      {
        "@type": "FAQPage",
        mainEntity: consultationFaqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  return (
    <>
      <a
        href="#register"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold text-ink-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to booking
      </a>
      <Header ctaLabel={`Book for ${price}`} />
      <main>
        <ConsultHero />
        <Problems />
        <Learn
          eyebrow="What we can work on"
          title="Bring Your Biggest Business Challenge"
          intro="Pick the area that matters most to your business right now – or tell us what's on your mind when you book."
        />
        <HowItWorks />
        <WhatYouGet />
        <Testimonials />
        <Register
          offerId="consultation"
          title={`Book Your 1:1 Consultation for ${price}`}
          subtitle="Share a few details and proceed to secure payment."
          note={offer.schedulingNote}
          included={[
            "A private 60-minute session, just you and our consultant",
            "Focused on your business and your biggest challenge",
            "Online video call – join from anywhere",
            "Practical, prioritised next steps",
            "We call you to fix a convenient time",
          ]}
        />
        <Faq items={consultationFaqs} ctaLabel={`Book Your Consultation for ${price}`} />
        <ConsultFinalCta />
      </main>
      <Footer title={offer.name} />
      <StickyMobileCta label={`Book for ${price}`} />
      <RegisterJump />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
