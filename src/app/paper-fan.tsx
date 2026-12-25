"use client";
import { useSyncExternalStore } from "react";
import BounceCards from "@/react-bits/BounceCards";

/** Made-up pages that anyone can try. */
export const SAMPLES = [
  { src: "/samples/tamil-bill.jpg", alt: "Try the Tamil electricity bill", language: "ta-IN" },
  { src: "/samples/paid-bill.jpg", alt: "Try the handwritten bill stamped paid", language: "en-IN" },
  { src: "/samples/bill.svg", alt: "Try the electricity bill", language: "en-IN" },
  { src: "/samples/notice.svg", alt: "Try the college notice", language: "en-IN" },
  { src: "/samples/hindi-bill.jpg", alt: "Try the part-paid Hindi bill", language: "hi-IN" },
];

const query = "(min-width: 64rem)";
const watch = (update: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
};

export function PaperFan({ onPick }: { onPick: (sample: (typeof SAMPLES)[number]) => void }) {
  const wide = useSyncExternalStore(watch, () => window.matchMedia(query).matches, () => false);
  return (
    <BounceCards
      className="fan"
      images={SAMPLES}
      containerWidth={wide ? 540 : 330}
      containerHeight={wide ? 400 : 220}
      cardSize={wide ? 216 : 124}
      spread={wide ? 78 : 49}
      rotation={9}
      arc={wide ? 26 : 14}
      animationDelay={0.35}
      animationStagger={0.07}
      bounciness={0.35}
      pushDistance={wide ? 60 : 24}
      borderWidth={0}
      borderColor="#ffffff"
      radius={3}
      onCardClick={(index) => onPick(SAMPLES[index])}
    />
  );
}
