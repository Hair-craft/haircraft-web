import { business } from "@/content/business";
import { socialName } from "@/lib/info/social";

/** Outline logos (Feather icons, MIT), drawn in the text colour. */
function SocialIcon({ name }: { name: string }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };
  if (name === "Instagram")
    return (
      <svg {...common}>
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  if (name === "Facebook")
    return (
      <svg {...common}>
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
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
  if (business.socialProfiles.length === 0) return null;
  return (
    <ul aria-label="HairCraft on social media" className={`flex flex-wrap gap-2 ${className}`}>
      {business.socialProfiles.map((url) => {
        const name = socialName(url);
        const icon = SocialIcon({ name });
        return (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer me"
              aria-label={`${name} (opens in a new tab)`}
              title={name}
              className="inline-flex h-10 min-w-10 items-center justify-center rounded-full px-2.5 text-deep-soft ring-1 ring-deep/15 transition hover:bg-sand hover:text-gold-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
            >
              {icon ?? <span className="text-sm font-medium">{name}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
