import type { Metadata } from "next";
import { productDescription, siteName, siteUrl } from "./site";
import { syncAppUser } from "@/lib/user-sync";
import { LandingPage } from "@/components/marketing/landing-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "FlowCore Digital | Lead Management for Service Businesses" },
  description: productDescription,
  alternates: { canonical: siteUrl + "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName,
    title: "FlowCore Digital | Lead Management for Service Businesses",
    description: productDescription,
  },
};

const brandNames = ["FlowCore", "Flow Core Digital", "FlowCoreDigital"];
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": siteUrl + "/#website",
      url: siteUrl,
      name: siteName,
      alternateName: brandNames,
      description: productDescription,
      publisher: { "@id": siteUrl + "/#organization" },
    },
    {
      "@type": "Organization",
      "@id": siteUrl + "/#organization",
      url: siteUrl,
      name: siteName,
      alternateName: brandNames,
    },
  ],
};

/** Always show marketing home — signed-in users choose dashboard from here. */
export default async function HomePage() {
  const user = await syncAppUser();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <LandingPage signedIn={Boolean(user)} />
    </>
  );
}
