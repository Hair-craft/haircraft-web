"use server";

import { cookies, headers } from "next/headers";
import { apiFetch } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import { ACCESS_COOKIE } from "@/lib/session/cookies";
import { clientFrom, clientHeaders, getProfile } from "@/lib/session/api";
import type { FieldErrors } from "./rules";

export interface RequestPrefill {
  name: string;
  phone: string;
  email: string;
}

/** The signed-in customer's details, to fill the form in; null when signed out. */
export async function requestPrefillAction(): Promise<RequestPrefill | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  try {
    const profile = await getProfile(token);
    return {
      name: [profile.firstName, profile.lastName].filter(Boolean).join(" "),
      phone: profile.phone?.replace(/^\+91/, "") ?? "",
      email: profile.email ?? "",
    };
  } catch {
    return null;
  }
}

export interface SendRequestInput {
  name: string;
  phone: string;
  email: string;
  issue: string;
  orderNumber: string;
  message: string;
  mediaIds: string[];
  website: string;
}

export type SendRequestResult =
  { ok: true; number: string } | { ok: false; error: string; fieldErrors: FieldErrors };

const FIELDS = new Set(["name", "phone", "email", "issue", "orderNumber", "message"]);

/** Sends the request to the shop (the API checks it again and emails both sides). */
export async function sendRequestAction(input: SendRequestInput): Promise<SendRequestResult> {
  try {
    const created = await apiFetch<{ number: string }>("/requests", {
      method: "POST",
      body: {
        name: String(input.name ?? "").slice(0, 100),
        phone: String(input.phone ?? "").slice(0, 20),
        email: String(input.email ?? "").slice(0, 254),
        issue: String(input.issue ?? ""),
        orderNumber: String(input.orderNumber ?? "").trim() || null,
        message: String(input.message ?? "").slice(0, 1000),
        mediaIds: Array.isArray(input.mediaIds) ? input.mediaIds.slice(0, 10).map(String) : [],
        ...(input.website ? { website: String(input.website).slice(0, 200) } : {}),
      },
      headers: clientHeaders(clientFrom(await headers())),
    });
    return { ok: true, number: created.number };
  } catch (error) {
    if (!isApiError(error)) throw error;
    if (error.status === 0 || error.status >= 500)
      return {
        ok: false,
        error: "We can't reach the shop at the moment. Please try again in a minute.",
        fieldErrors: {},
      };
    const fieldErrors: FieldErrors = {};
    for (const item of error.fieldErrors) {
      const field = item.field === "mediaIds" ? "media" : item.field;
      if (field === "media" || FIELDS.has(field))
        fieldErrors[field as keyof FieldErrors] = item.messages[0];
    }
    return {
      ok: false,
      error:
        error.status === 429
          ? error.message
          : Object.keys(fieldErrors).length
            ? "Please check the highlighted fields."
            : error.message,
      fieldErrors,
    };
  }
}
