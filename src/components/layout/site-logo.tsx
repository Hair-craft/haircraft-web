import Image from "next/image";
import { getSiteAssets, siteSrc } from "@/lib/api/site-assets";

/** The built-in logo (1240 × 1088, transparent PNG). */
export const LOGO_SRC = "/images/logo.png";

/**
 * The shop's logo in the header, footer and checkout: the one a Super admin chose in the
 * admin's Site images (owner, 2026-12-08), else the built-in file. Same shape either way
 * (the admin only accepts 1240 × 1088-shaped transparent PNGs), so the layout doesn't move.
 * Search engines and share pictures keep the built-in file, which has a fixed address.
 */
export async function SiteLogo({
  alt,
  className,
  eager = false,
}: {
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const src = siteSrc(await getSiteAssets(), "logo", LOGO_SRC);
  return (
    <Image
      src={src}
      alt={alt}
      width={73}
      height={64}
      loading={eager ? "eager" : undefined}
      className={className}
    />
  );
}
