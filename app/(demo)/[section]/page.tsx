import { routes, slug } from "@/lib/demo";
import { notFound } from "next/navigation";
import { publishedPreview } from "@/lib/published";
import Presentation from "@/components/presentation";
export const dynamic = "force-dynamic";
export function generateStaticParams() {
  return routes.map((name) => ({ section: slug(name) }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const name = routes.find((r) => slug(r) === section);
  if (!name) notFound();
  return (
    <Presentation
      key={section}
      name={name}
      initial={await publishedPreview()}
    />
  );
}
