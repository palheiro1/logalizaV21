import confetti from "canvas-confetti";
import { useEffect, useRef, useState } from "react";

async function celebrateWin() {
  try {
    await confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      disableForReducedMotion: true,
    });
  } catch {
    // A browser without a working canvas can still show the result and the guide.
  }
}

export function usePostGameGuide() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [outcome, finishRound] = useState<"win" | "loss" | null>(null);
  useEffect(() => {
    if (!outcome) return;
    headingRef.current?.focus();
    if (outcome === "win") void celebrateWin();
  }, [outcome]);
  return { headingRef, finishRound };
}
