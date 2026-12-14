import Presentation from "@/components/presentation";
import { publishedPreview } from "@/lib/published";

export default async function AddBeneficiaryPage() {
  return <Presentation name="Add Beneficiary Account" initial={await publishedPreview()} />;
}
