import { notFound } from "next/navigation";
import Presentation from "@/components/presentation";
import { bankingGroups, bankingSlug, transactionGroup } from "@/lib/banking-navigation";
import { publishedPreview } from "@/lib/published";

export default async function BankingPage({ params }: { params: Promise<{ category: string; page: string }> }) {
  const { category, page } = await params;
  const group = [...bankingGroups, transactionGroup].find((item) => bankingSlug(item.name) === category);
  const name = group?.pages.find((item) => bankingSlug(item) === page);
  if (!name) notFound();
  return <Presentation name={name} initial={await publishedPreview()} />;
}
