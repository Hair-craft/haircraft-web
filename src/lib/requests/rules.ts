/**
 * The request form behind the WhatsApp button (owner, 2026-12-17): the
 * issues, the photo and video rules and the checks made before sending. The
 * API checks everything again; these give quick, friendly answers.
 */

export const REQUEST_ISSUES = [
  { value: "PAYMENT", label: "Payment related" },
  { value: "EXCHANGE", label: "Exchange" },
  { value: "ORDER", label: "Order" },
  { value: "DELIVERY", label: "Delivery issue" },
  { value: "ENQUIRY", label: "Enquiry related" },
  { value: "OTHER", label: "Other" },
] as const;
export type RequestIssue = (typeof REQUEST_ISSUES)[number]["value"];

/** Issues sent without an order number: questions that may come before any order (owner, 2026-12-17). */
export const ISSUES_WITHOUT_ORDER: readonly string[] = ["PAYMENT", "ENQUIRY", "OTHER"];
/** Whether the order number is needed for this issue. */
export const needsOrderNumber = (issue: string) => !ISSUES_WITHOUT_ORDER.includes(issue);

export const MEDIA_RULES = {
  minExchangeImages: 3,
  minExchangeVideos: 1,
  maxImages: 8,
  maxVideos: 2,
  maxImageBytes: 10 * 1024 * 1024,
  maxVideoBytes: 50 * 1024 * 1024,
} as const;

/** What the file pickers offer (the API checks the bytes). */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
export const VIDEO_ACCEPT = "video/mp4,video/quicktime,.mp4,.mov";

export type MediaKind = "IMAGE" | "VIDEO";

/** A picked file's kind from its type or name, before uploading; null when not allowed. */
export function mediaKindOf(file: { name: string; type: string }): MediaKind | null {
  const name = file.name.toLowerCase();
  if (
    /^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) ||
    /\.(jpe?g|png|webp|heic|heif)$/.test(name)
  )
    return "IMAGE";
  if (/^video\/(mp4|quicktime)$/.test(file.type) || /\.(mp4|mov)$/.test(name)) return "VIDEO";
  return null;
}

/** Why a picked file can't be added, or null when it can. */
export function fileProblem(
  file: { name: string; type: string; size: number },
  have: { images: number; videos: number },
): string | null {
  const kind = mediaKindOf(file);
  if (!kind) return `${file.name}: photos can be JPG, PNG, WEBP or HEIC, and videos MP4 or MOV.`;
  if (kind === "IMAGE") {
    if (file.size > MEDIA_RULES.maxImageBytes) return `${file.name} is over 10 MB.`;
    if (have.images >= MEDIA_RULES.maxImages)
      return `You can add up to ${MEDIA_RULES.maxImages} photos.`;
  } else {
    if (file.size > MEDIA_RULES.maxVideoBytes)
      return `${file.name} is over 50 MB. A short clip (about 30 seconds) is enough.`;
    if (have.videos >= MEDIA_RULES.maxVideos)
      return `You can add up to ${MEDIA_RULES.maxVideos} videos.`;
  }
  return null;
}

export interface RequestFields {
  name: string;
  phone: string;
  email: string;
  issue: string;
  orderNumber: string;
  message: string;
}

export type FieldErrors = Partial<Record<keyof RequestFields | "media", string>>;

const PHONE = /^(?:\+?91|0)?[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is missing or wrong before sending; empty when it can go. */
export function checkRequest(
  fields: RequestFields,
  media: { images: number; videos: number; uploading: number },
): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.name.trim()) errors.name = "Enter your name.";
  if (!PHONE.test(fields.phone.replace(/[\s\-().]/g, "")))
    errors.phone = "Enter an Indian mobile number, e.g. 98123 45678.";
  if (!EMAIL.test(fields.email.trim())) errors.email = "Enter a valid email address.";
  if (!REQUEST_ISSUES.some((issue) => issue.value === fields.issue))
    errors.issue = "Choose what your request is about.";
  if (needsOrderNumber(fields.issue) && !fields.orderNumber.trim())
    errors.orderNumber = "Enter your order number.";
  if (!fields.message.trim()) errors.message = "Tell us what happened.";
  else if (fields.message.trim().length > 1000) errors.message = "Keep it under 1000 characters.";
  if (media.uploading > 0) errors.media = "Wait for your photos and videos to finish uploading.";
  else if (fields.issue === "EXCHANGE") {
    if (
      media.images < MEDIA_RULES.minExchangeImages ||
      media.videos < MEDIA_RULES.minExchangeVideos
    )
      errors.media = `For an exchange, add at least ${MEDIA_RULES.minExchangeImages} photos and ${MEDIA_RULES.minExchangeVideos} video of the item (you have ${media.images} ${media.images === 1 ? "photo" : "photos"} and ${media.videos} ${media.videos === 1 ? "video" : "videos"}).`;
  }
  return errors;
}

/** "2.4 MB". */
export function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
