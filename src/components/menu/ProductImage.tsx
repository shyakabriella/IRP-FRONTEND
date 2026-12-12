"use client";

import { useState } from "react";
import Image from "next/image";
import {
  UtensilsCrossed,
  Maximize2,
  X,
} from "lucide-react";

export default function ProductImage({
  src,
  name,
  compact = false,
}: {
  src: string;
  name: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-slate-100 ${
          compact ? "aspect-[4/3]" : "aspect-[16/10]"
        }`}
      >
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
            <UtensilsCrossed size={36} />
            <span className="text-xs">No image available</span>
          </div>
        ) : (
          <>
            <Image
              src={src}
              alt={name}
              fill
              unoptimized
              loading="lazy"
              sizes="(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 hover:scale-105"
              onError={() => setFailed(true)}
            />

            <button
              type="button"
              aria-label={`Enlarge ${name} image`}
              onClick={() => setExpanded(true)}
              className="absolute bottom-3 right-3 rounded-lg bg-black/45 p-2 text-white hover:bg-black/65"
            >
              <Maximize2 size={17} />
            </button>
          </>
        )}
      </div>

      {expanded && !failed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} image preview`}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-5"
          onClick={() => setExpanded(false)}
        >
          <button
            type="button"
            className="absolute right-5 top-5 rounded-xl bg-white/20 p-3 text-white"
            aria-label="Close image preview"
            onClick={() => setExpanded(false)}
          >
            <X size={24} />
          </button>

          <div className="relative h-[80vh] w-full max-w-5xl">
            <Image
              src={src}
              alt={name}
              fill
              unoptimized
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
