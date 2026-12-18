import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DemoPublicProfile } from "@/components/profile/DemoPublicProfile";
import { VendorProfile } from "@/components/profile/VendorProfile";
import { JsonLd } from "@/components/seo/JsonLd";
import { isRemoteApi } from "@/lib/api-config";
import { getCategory, getVendor, isKnownVendorSlug, listAllCategories, listAllCities, listSimilar, listVendors } from "@/lib/api";
import { breadcrumbSchema, vendorSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  // Published, non-venue listings only; unpublished profiles 404.
  // Skip at build when API_URL is set (dynamic at request time).
  if (isRemoteApi()) return [];
  const { items } = await listVendors({ limit: 10000 });
  return items.filter((v) => v.category !== "venues").map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: PageProps<"/vendors/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await getVendor(slug);
  if (!vendor) return { title: "Vendor", robots: { index: false, follow: false } };
  const image = vendor.cover?.src ?? vendor.cardPhotos[0]?.src;
  return pageMeta({
    title: `${vendor.name} · ${vendor.categoryName} in ${vendor.cityName}`,
    description: vendor.tagline || `${vendor.name} — ${vendor.categoryName} in ${vendor.cityName}.`,
    path: `/vendors/${vendor.slug}`,
    image,
  });
}

export default async function VendorPage({ params }: PageProps<"/vendors/[slug]">) {
  const { slug } = await params;
  const vendor = await getVendor(slug);
  if (!vendor) {
    // Unpublished known slug (sample mode) or any miss with the API → 404.
    // Unknown slugs no longer fall through to the demo overlay.
    if (isRemoteApi() || (await isKnownVendorSlug(slug))) notFound();
    notFound();
  }
  if (vendor.venue || vendor.category === "venues") redirect(`/venues/${vendor.slug}`);

  const [similar, category, categories, cities] = await Promise.all([
    listSimilar(slug),
    getCategory(vendor.category),
    listAllCategories(),
    listAllCities(),
  ]);

  const profile = <VendorProfile vendor={vendor} similar={similar} categoryFields={category?.fields} />;

  return (
    <>
      <JsonLd
        schema={[
          vendorSchema(vendor),
          breadcrumbSchema([
            { name: "Vendors", path: "/vendors" },
            { name: `${vendor.categoryName} in ${vendor.cityName}`, path: `/vendors/${vendor.category}/${vendor.baseCity}` },
            { name: vendor.name, path: `/vendors/${vendor.slug}` },
          ]),
        ]}
      />
      {isRemoteApi() ? (
        profile
      ) : (
        <DemoPublicProfile
          slug={slug}
          categories={categories.map(({ slug: s, name, fields }) => ({ slug: s, name, fields }))}
          cities={cities.map(({ slug: s, name }) => ({ slug: s, name }))}
          similar={similar}
          fallback={profile}
        />
      )}
    </>
  );
}
