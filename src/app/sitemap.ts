import type { MetadataRoute } from "next";
import { getPriceDataRepository } from "@/lib/repository";
import { SITE } from "@/data/metadata";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const repository = getPriceDataRepository();
  const [reports, metadataset] = await Promise.all([
    repository.getReports(),
    repository.getMetadata(),
  ]);
  const lastModified = new Date(metadataset.lastUpdated);

  const routes: MetadataRoute.Sitemap = [
    { url: `${SITE.url}/`, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE.url}/explorar`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.url}/informes`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.url}/metodologia`, lastModified, changeFrequency: "yearly", priority: 0.7 },
    { url: `${SITE.url}/datos`, lastModified, changeFrequency: "monthly", priority: 0.7 },
  ];

  for (const report of reports) {
    routes.push({
      url: `${SITE.url}/informes/${report.slug}`,
      lastModified: new Date(report.publishedAt),
      changeFrequency: "yearly",
      priority: 0.6,
    });
  }

  return routes;
}
