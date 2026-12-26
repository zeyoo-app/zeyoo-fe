import { Card } from "./Card";

interface StatCardProps {
  value: string;
  label: string;
  caption?: string;
}

/** A dashboard KPI tile: mono value (the data-product signature), label, trend caption. */
export function StatCard({ value, label, caption }: StatCardProps) {
  return (
    <Card className="@container min-w-0 p-4">
      {/* Long amounts shrink with a narrow tile, then wrap, rather than spill out of it. */}
      <p className="break-words font-numeric text-lg text-text @[11.5rem]:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-[13px] text-text-muted">{label}</p>
      {caption ? (
        <p className="mt-0.5 text-xs text-green-text">{caption}</p>
      ) : null}
    </Card>
  );
}
