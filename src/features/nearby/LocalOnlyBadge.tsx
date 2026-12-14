import { MapPin } from "lucide-react";

import { Badge } from "@/design-system";
import { tr } from "@/shared/i18n";

/** "Local only", or "Not in your area" when the creator is known to be outside it. */
export function LocalOnlyBadge({ inArea }: { inArea?: boolean | null }) {
  if (inArea === false) {
    return (
      <Badge tone="warning" className="inline-flex items-center gap-1">
        <MapPin className="size-3" aria-hidden />
        {tr("Not in your area")}
      </Badge>
    );
  }
  return (
    <Badge tone="accent" className="inline-flex items-center gap-1">
      <MapPin className="size-3" aria-hidden />
      {tr("Local only")}
    </Badge>
  );
}
