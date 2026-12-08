"use client";

import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export interface ComparePhoto {
  src: string;
  /** What it shows, for screen readers. */
  alt: string;
}

/**
 * A before / after photo comparison for the top of a listing page (owner, 2026-12-08:
 * "like in wigs section use this effect and topper section use those before after image
 * settings"). Works like the home page's video one: the After photo fills the frame, the
 * Before photo shows on the left up to the divider, which follows the pointer (mouse or
 * finger). No Before / After words on the photos (owner, 2026-12-08); screen readers get them
 * from the photos' descriptions. Keyboard: the divider is a slider (arrow keys, Home, End). Photos are 4:5,
 * uploaded per category in the admin's Site images.
 */
export function ComparePhotos({
  before,
  after,
  className,
}: {
  before: ComparePhoto;
  after: ComparePhoto;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);

  const track = (event: PointerEvent<HTMLDivElement>) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(clamp(((event.clientX - rect.left) / rect.width) * 100));
  };

  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const next: Record<string, number> = {
      ArrowLeft: position - step,
      ArrowDown: position - step,
      ArrowRight: position + step,
      ArrowUp: position + step,
      Home: 0,
      End: 100,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    setPosition(clamp(next[event.key]));
  };

  return (
    <div
      ref={box}
      className={`relative aspect-[4/5] w-full touch-pan-y overflow-hidden rounded-2xl bg-sand shadow-[0_18px_36px_-20px_rgba(11,41,26,0.45)] select-none ${className ?? ""}`}
      onPointerMove={track}
      onPointerDown={track}
    >
      {/* After: the whole frame. Before: the same frame, cut off at the divider. */}
      {[after, before].map((photo, i) => (
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 768px) 16rem, 80vw"
          draggable={false}
          className="object-cover"
          style={i === 1 ? { clipPath: `inset(0 ${100 - position}% 0 0)` } : undefined}
        />
      ))}

      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,0.35)]"
        style={{ left: `${position}%` }}
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label="Compare before and after"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          aria-valuetext={`${Math.round(position)}% before`}
          onKeyDown={key}
          className="pointer-events-auto absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-deep shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <svg
            viewBox="0 0 24 24"
            width={20}
            height={20}
            aria-hidden
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 6l-5 6 5 6M15 6l5 6-5 6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
