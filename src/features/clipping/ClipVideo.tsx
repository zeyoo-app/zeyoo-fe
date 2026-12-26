import { cn } from "@/design-system";

/** A video in the page: upright clips stay narrow, long source videos use the width. */
export function ClipVideo({ url, wide = false }: { url: string; wide?: boolean }) {
  return (
    <video
      src={url}
      controls
      playsInline
      preload="metadata"
      className={cn(
        "mx-auto rounded-xl bg-black object-contain",
        wide ? "max-h-[420px] w-full" : "aspect-[9/16] max-h-[520px] max-w-full",
      )}
    />
  );
}
