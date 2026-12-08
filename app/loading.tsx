import { Lily } from "@/components/ui/ornaments";

export default function Loading() {
  return (
    <div className="loading-bloom" role="status">
      <Lily size={96} />
      <p>Turning the page…</p>
    </div>
  );
}
