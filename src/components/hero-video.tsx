"use client";

import { useEffect, useRef } from "react";

/**
 * Full-bleed hero background video.
 *
 * Sits at half opacity over the hero's black background so the footage reads
 * as a dimmed backdrop rather than competing with the copy. Pauses when the
 * tab is hidden and stays on the poster frame for reduced-motion users.
 */
export function HeroVideo({
  src = "/Videos/hero.mp4",
  poster = "/Videos/hero-poster.jpg",
}: {
  src?: string;
  poster?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const syncPlayback = () => {
      if (reducedMotion.matches || document.hidden) {
        video.pause();
      } else {
        void video.play().catch(() => {
          // Autoplay can be refused by the browser; the poster stays visible.
        });
      }
    };

    syncPlayback();
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);

    return () => {
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, []);

  return (
    <video
      ref={videoRef}
      aria-hidden="true"
      tabIndex={-1}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
