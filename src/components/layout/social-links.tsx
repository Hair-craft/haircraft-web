import { useId } from "react";

import { business } from "@/content/business";
import { socialName } from "@/lib/info/social";

/**
 * The brands' own logos in their own colours (owner, 2026-12-08: the outline icons were
 * hard to see on the cream footer; "add them original logo of facebook and instagram").
 * Facebook: the blue circle with a white "f" (Simple Icons path, CC0; brand blue #0866FF).
 * Instagram: the app icon, a white camera on the brand gradient.
 */
function SocialIcon({ name, id }: { name: string; id: string }) {
  const common = {
    width: 28,
    height: 28,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
    focusable: "false" as const,
  };
  if (name === "Instagram")
    return (
      <svg {...common}>
        <defs>
          <radialGradient id={`${id}-ig`} cx="0.28" cy="1.08" r="1.25">
            <stop offset="0" stopColor="#FFDD55" />
            <stop offset="0.12" stopColor="#FFDD55" />
            <stop offset="0.45" stopColor="#FF543E" />
            <stop offset="0.75" stopColor="#C837AB" />
            <stop offset="1" stopColor="#5851DB" />
          </radialGradient>
        </defs>
        <rect width="24" height="24" rx="6" fill={`url(#${id}-ig)`} />
        <g fill="none" stroke="#fff" strokeWidth="1.7">
          <rect x="5" y="5" width="14" height="14" rx="4" />
          <circle cx="12" cy="12" r="3.3" />
        </g>
        <circle cx="16.1" cy="7.9" r="0.95" fill="#fff" />
      </svg>
    );
  if (name === "Facebook")
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="11.5" fill="#fff" />
        <path
          fill="#0866FF"
          d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
        />
      </svg>
    );
  return null;
}

/**
 * The shop's social profiles as logos (owner, 2026-12-01: "use insta and fb logos not full
 * text"), in the footer and on the Contact page. Each link is named for screen readers;
 * a site without a logo here shows its name.
 */
export function SocialLinks({ className = "" }: { className?: string }) {
  // Unique gradient ids: the footer and the Contact page can both be on one page.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (business.socialProfiles.length === 0) return null;
  return (
    <ul aria-label="Hair Craft on social media" className={`flex flex-wrap gap-2 ${className}`}>
      {business.socialProfiles.map((url) => {
        const name = socialName(url);
        const icon = SocialIcon({ name, id });
        return (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer me"
              aria-label={`${name} (opens in a new tab)`}
              title={name}
              className="inline-flex h-10 min-w-10 items-center justify-center rounded-full px-1.5 text-deep-soft transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep motion-reduce:hover:scale-100"
            >
              {icon ?? <span className="text-sm font-medium">{name}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
