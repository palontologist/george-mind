"use client";

import dynamic from "next/dynamic";

/**
 * Client boundary for the flow canvas. Next 16 only allows `ssr: false`
 * inside Client Components, so the lazy import lives here while the
 * surrounding story stays server-rendered.
 */
const MindFlow = dynamic(() => import("./MindFlow"), {
  ssr: false,
  loading: () => (
    <div className="h-[240px] rounded-xl border border-line bg-ground-deep sm:h-[300px]" />
  ),
});

export default function MindFlowLazy() {
  return <MindFlow />;
}
