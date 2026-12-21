"use client";

import { useEffect, useRef } from "react";

/**
 * A proof clip from the physical world. Autoplays muted and looping like a
 * living exhibit, but stands still for anyone who asks for reduced motion.
 */
export default function ProofVideo({
  src,
  label,
}: {
  src: string;
  label?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.pause();
    } else {
      v.play().catch(() => {});
    }
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      autoPlay
      preload="metadata"
      aria-label={label ?? "Proof clip"}
      className="mt-2 aspect-video w-full rounded-lg border border-line bg-ground-deep object-cover"
    />
  );
}
