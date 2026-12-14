import Presentation from "@/components/presentation";
import { publishedPreview } from "@/lib/published";

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  return <Presentation name="Send Payment" beneficiaryId={(await params).id} initial={await publishedPreview()} />;
}
