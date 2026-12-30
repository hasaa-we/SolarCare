import type { Metadata } from "next";
import Hero from "@/components/landingPage/hero";
import ProductPreview from "@/components/landingPage/product-preview";
import Features from "@/components/landingPage/features";
import HowItWorks from "@/components/landingPage/how-it-works";
import CTA from "@/components/landingPage/cta";

export const metadata: Metadata = {
  title: "Better care for every solar system",
  description:
    "Manage solar maintenance plans, organize technician visits and share clear reports with homeowners.",
};

export default function MarketingPage() {
  return (
    <>
      <Hero />
      <ProductPreview />
      <Features />
      <HowItWorks />
      <CTA />
    </>
  );
}
