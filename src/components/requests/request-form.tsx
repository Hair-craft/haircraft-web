"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { cx } from "@/lib/cx";
import { requestPrefillAction, sendRequestAction } from "@/lib/requests/actions";
import {
  checkRequest,
  fileProblem,
  fileSize,
  IMAGE_ACCEPT,
  MEDIA_RULES,
  mediaKindOf,
  needsOrderNumber,
  REQUEST_ISSUES,
  VIDEO_ACCEPT,
  type FieldErrors,
  type MediaKind,
  type RequestFields,
} from "@/lib/requests/rules";

interface Upload {
  key: string;
  name: string;
  size: number;
  kind: MediaKind;
  /** 0–100 while uploading. */
  progress: number;
  /** The API's id once uploaded. */
  id: string | null;
  error: string | null;
  abort: (() => void) | null;
}

const EMPTY: RequestFields = {
  name: "",
  phone: "",
  email: "",
  issue: "",
  orderNumber: "",
  message: "",
};

/** Sends one file to `/api/requests/upload`, reporting progress. */
function uploadFile(
  file: File,
  onProgress: (percent: number) => void,
): { done: Promise<string>; abort: () => void } {
  const xhr = new XMLHttpRequest();
  const done = new Promise<string>((resolve, reject) => {
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as {
          success?: boolean;
          data?: { id: string };
          message?: string;
        };
        if (xhr.status < 300 && body.success && body.data?.id) resolve(body.data.id);
        else reject(new Error(body.message ?? "The upload didn't work. Please try again."));
      } catch {
        reject(new Error("The upload didn't work. Please try again."));
      }
    };
    xhr.onerror = () =>
      reject(new Error("The upload didn't work. Check your connection and try again."));
    xhr.onabort = () => reject(new Error("Cancelled"));
  });
  const form = new FormData();
  form.append("file", file);
  xhr.open("POST", "/api/requests/upload");
  xhr.send(form);
  return { done, abort: () => xhr.abort() };
}

/**
 * The request form (owner, 2026-12-17): contact details, the issue (the
 * request's tag), the order number, a message, and photos and videos, which
 * upload one by one as they are picked. An exchange needs at least 3 photos
 * and 1 video.
 */
export function RequestForm({
  onDone,
  doneLabel = "Close",
}: {
  onDone: () => void;
  /** The button shown after sending: "Close" in the dialog. */
  doneLabel?: string;
}) {
  const [fields, setFields] = useState<RequestFields>(EMPTY);
  const [website, setWebsite] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const messageId = useId();
  const counter = useRef(0);

  // Signed in: fill in the name, phone and email (they can still be changed).
  useEffect(() => {
    let live = true;
    void requestPrefillAction().then((prefill) => {
      if (!live || !prefill) return;
      setFields((current) => ({
        ...current,
        name: current.name || prefill.name,
        phone: current.phone || prefill.phone,
        email: current.email || prefill.email,
      }));
    });
    return () => {
      live = false;
    };
  }, []);

  const ready = uploads.filter((u) => u.id);
  const counts = {
    images: ready.filter((u) => u.kind === "IMAGE").length,
    videos: ready.filter((u) => u.kind === "VIDEO").length,
    uploading: uploads.filter((u) => !u.id && !u.error).length,
  };
  const exchange = fields.issue === "EXCHANGE";

  const set = (name: keyof RequestFields) => (value: string) => {
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const update = (key: string, change: Partial<Upload>) =>
    setUploads((current) => current.map((u) => (u.key === key ? { ...u, ...change } : u)));

  function pick(files: FileList | null) {
    if (!files) return;
    setPickError(null);
    setErrors((current) => ({ ...current, media: undefined }));
    const have = {
      images: uploads.filter((u) => u.kind === "IMAGE" && !u.error).length,
      videos: uploads.filter((u) => u.kind === "VIDEO" && !u.error).length,
    };
    const problems: string[] = [];
    for (const file of Array.from(files)) {
      const problem = fileProblem(file, have);
      const kind = mediaKindOf(file);
      if (problem || !kind) {
        problems.push(problem ?? `${file.name} can't be added.`);
        continue;
      }
      if (kind === "IMAGE") have.images += 1;
      else have.videos += 1;
      const key = `u${++counter.current}`;
      const { done, abort } = uploadFile(file, (progress) => update(key, { progress }));
      setUploads((current) => [
        ...current,
        { key, name: file.name, size: file.size, kind, progress: 0, id: null, error: null, abort },
      ]);
      done.then(
        (id) => update(key, { id, progress: 100, abort: null }),
        (error: Error) =>
          error.message === "Cancelled"
            ? setUploads((current) => current.filter((u) => u.key !== key))
            : update(key, { error: error.message, abort: null }),
      );
    }
    if (problems.length) setPickError(problems.join(" "));
  }

  function remove(upload: Upload) {
    if (upload.abort) upload.abort();
    setUploads((current) => current.filter((u) => u.key !== upload.key));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = checkRequest(fields, counts);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError("Please check the highlighted fields.");
      return;
    }
    setSending(true);
    try {
      const result = await sendRequestAction({
        ...fields,
        mediaIds: ready.map((u) => u.id!),
        website,
      });
      if (result.ok) setSent(result.number);
      else {
        setErrors(result.fieldErrors);
        setFormError(result.error);
      }
    } catch {
      setFormError("We can't reach the shop at the moment. Please try again in a minute.");
    } finally {
      setSending(false);
    }
  }

  if (sent)
    return (
      <div className="flex flex-col items-start gap-4 py-2" role="status">
        <p className="text-sm font-semibold tracking-[0.15em] text-gold uppercase">Request sent</p>
        <p className="font-display text-3xl">{sent}</p>
        <p className="text-sm">
          Thank you. We&apos;ve emailed you a copy and usually reply within one working day, by
          phone or email. Please keep your request number handy.
        </p>
        <Button type="button" onClick={onDone}>
          {doneLabel}
        </Button>
      </div>
    );

  const control =
    "w-full rounded-lg border bg-sand px-4 py-3 text-deep shadow-sm placeholder:text-muted/70 focus-visible:border-deep focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-deep/40";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Tell us what happened and we&apos;ll get back to you. Fields marked * are required.
      </p>
      <Input
        label="Your name"
        required
        autoComplete="name"
        maxLength={100}
        value={fields.name}
        onChange={(e) => set("name")(e.target.value)}
        error={errors.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Phone number"
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          addon="+91"
          maxLength={16}
          value={fields.phone}
          onChange={(e) => set("phone")(e.target.value)}
          error={errors.phone}
        />
        <Input
          label="Email"
          required
          type="email"
          autoComplete="email"
          maxLength={254}
          value={fields.email}
          onChange={(e) => set("email")(e.target.value)}
          error={errors.email}
        />
      </div>
      <Select
        label="What is it about?"
        required
        value={fields.issue}
        onChange={(e) => set("issue")(e.target.value)}
        error={errors.issue}
        placeholder="Choose an issue"
        options={REQUEST_ISSUES}
      />
      <Input
        label="Order ID"
        required={needsOrderNumber(fields.issue)}
        placeholder="e.g. HC-105144"
        autoCapitalize="characters"
        maxLength={30}
        hint={
          fields.issue && !needsOrderNumber(fields.issue)
            ? "Optional for this request."
            : "On your order email and in My orders."
        }
        value={fields.orderNumber}
        onChange={(e) => set("orderNumber")(e.target.value)}
        error={errors.orderNumber}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={messageId} className="text-xs font-semibold tracking-wide text-deep">
          Message
          <span aria-hidden className="ml-0.5 text-gold">
            *
          </span>
        </label>
        <textarea
          id={messageId}
          required
          rows={4}
          maxLength={1000}
          value={fields.message}
          onChange={(e) => set("message")(e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${messageId}-error` : `${messageId}-hint`}
          className={cx(control, errors.message ? "border-red-600" : "border-line")}
        />
        {errors.message ? (
          <p id={`${messageId}-error`} role="alert" className="text-xs font-medium text-red-700">
            {errors.message}
          </p>
        ) : (
          <p id={`${messageId}-hint`} className="text-xs text-muted">
            {fields.message.length}/1000
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-3 rounded-2xl border border-line bg-white/60 p-4">
        <legend className="px-1 text-xs font-semibold tracking-wide">
          Photos and videos{exchange ? <span className="ml-0.5 text-gold">*</span> : null}
        </legend>
        <p className="text-xs text-muted">
          {exchange
            ? `For an exchange: at least ${MEDIA_RULES.minExchangeImages} clear photos and ${MEDIA_RULES.minExchangeVideos} short video of the item, showing the problem.`
            : "Optional. They help us sort it out faster."}{" "}
          Up to {MEDIA_RULES.maxImages} photos (JPG, PNG, WEBP or HEIC, 10 MB each) and{" "}
          {MEDIA_RULES.maxVideos} videos (MP4 or MOV, 50 MB each).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => photoInput.current?.click()}
          >
            Add photos
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => videoInput.current?.click()}
          >
            Add video
          </Button>
          <input
            ref={photoInput}
            type="file"
            accept={IMAGE_ACCEPT}
            multiple
            hidden
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={videoInput}
            type="file"
            accept={VIDEO_ACCEPT}
            hidden
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
        {exchange ? (
          <p className="text-xs font-medium" aria-live="polite">
            {counts.images}/{MEDIA_RULES.minExchangeImages} photos · {counts.videos}/
            {MEDIA_RULES.minExchangeVideos} video
          </p>
        ) : null}
        {uploads.length ? (
          <ul className="flex flex-col gap-2" aria-label="Your files">
            {uploads.map((u) => (
              <li
                key={u.key}
                className="flex items-center gap-3 rounded-lg bg-sand px-3 py-2 text-xs"
              >
                <span aria-hidden className="shrink-0 font-semibold">
                  {u.kind === "IMAGE" ? "Photo" : "Video"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{u.name}</span>
                  {u.error ? (
                    <span className="block text-red-700" role="alert">
                      {u.error}
                    </span>
                  ) : u.id ? (
                    <span className="block text-muted">{fileSize(u.size)} · uploaded</span>
                  ) : (
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-sand-deep">
                      <span
                        className="block h-full bg-deep transition-[width]"
                        style={{ width: `${u.progress}%` }}
                        role="progressbar"
                        aria-label={`Uploading ${u.name}`}
                        aria-valuenow={u.progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => remove(u)}
                  className="shrink-0 rounded-full px-2 py-1 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-deep"
                  aria-label={`Remove ${u.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {pickError ? (
          <p role="alert" className="text-xs font-medium text-red-700">
            {pickError}
          </p>
        ) : null}
        {errors.media ? (
          <p role="alert" className="text-xs font-medium text-red-700">
            {errors.media}
          </p>
        ) : null}
      </fieldset>

      {/* Left empty by people; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      {formError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={sending}>
        {sending ? "Sending…" : "Send request"}
      </Button>
    </form>
  );
}
