"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Our story's video (owner, 2026-12-08: the video instead of the photo). Muted, looping,
 * no sound controls: it plays only while on screen and pauses when it scrolls away. Its
 * first frame (the poster) loads only as the section nears the screen, and the video itself
 * only when it is on screen, so neither competes with the hero on the way in. People who
 * prefer reduced motion see the still first frame.
 */
export function StoryVideo({
  src,
  poster,
  label,
}: {
  src: string;
  poster?: string;
  label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "1200px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const clip = video.current;
        if (!clip) return;
        if (entry?.isIntersecting) {
          clip.preload = "auto";
          void clip.play().catch(() => {});
        } else clip.pause();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="absolute inset-0">
      <video
        ref={video}
        src={src}
        poster={near ? poster : undefined}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
