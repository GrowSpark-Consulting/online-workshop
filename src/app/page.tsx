import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { RegisterJump } from "@/components/RegisterJump";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import { Activities } from "@/components/sections/Activities";
import { Brochure } from "@/components/sections/Brochure";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import { GrowthJourney } from "@/components/sections/GrowthJourney";
import { Intro } from "@/components/sections/Intro";
import { Learn } from "@/components/sections/Learn";
import { Problems } from "@/components/sections/Problems";
import { Register } from "@/components/sections/Register";
import { Testimonials } from "@/components/sections/Testimonials";
import { eventConfig } from "@/config/event";
import { getFaqs } from "@/lib/faqs";
import { isBrochureAvailable } from "@/lib/brochure";

export default function LandingPage() {
  const brochureAvailable = isBrochureAvailable();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: eventConfig.organiser },
      {
        "@type": "FAQPage",
        mainEntity: getFaqs().map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  return (
    <>
      <a
        href="#register"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold text-ink-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to registration
      </a>
      <Header />
      <main>
        <Hero brochureAvailable={brochureAvailable} />
        <Problems />
        <Intro />
        <Learn />
        <Activities />
        <GrowthJourney />
        <Brochure available={brochureAvailable} />
        <Testimonials />
        <Register />
        <Faq />
        <FinalCta brochureAvailable={brochureAvailable} />
      </main>
      <Footer />
      <StickyMobileCta />
      <RegisterJump />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
