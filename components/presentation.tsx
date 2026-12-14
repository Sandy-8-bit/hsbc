"use client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { useState } from "react";
import Workspace from "./workspace";
import type { publishedPreview } from "@/lib/published";
type Props = {
  name: string;
  beneficiaryId?: string;
  initial: Awaited<ReturnType<typeof publishedPreview>>;
};
function Published({ name, initial, beneficiaryId }: Props) {
  const state = useQuery({
    queryKey: ["published"],
    initialData: { published: initial },
    staleTime: 10000,
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await fetch("/api/demo/publication", { cache: "no-store" });
      if (!r.ok) throw Error("Could not refresh publication");
      return (await r.json()) as { published: Props["initial"] };
    },
  });
  return (
    <>
      {state.isError && (
        <p role="alert">
          Refresh failed. Showing the last loaded scenario.{" "}
          <button onClick={() => state.refetch()}>Retry</button>
        </p>
      )}
      <Workspace name={name} beneficiaryId={beneficiaryId} published={state.data.published} />
    </>
  );
}
export default function Presentation(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Published {...props} />
    </QueryClientProvider>
  );
}
