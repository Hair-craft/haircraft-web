"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { CloseIcon } from "@/components/ui/icons";
import { RequestForm } from "./request-form";

/** A support headset: the closed contact button. */
function SupportIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-7"
    >
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <path d="M4 14a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2v-2Z" />
      <path d="M20 14a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2v-2Z" />
      <path d="M18 18v.5a2.5 2.5 0 0 1-2.5 2.5H12" />
    </svg>
  );
}

/** A note with a pencil: the request form. */
function RequestIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
      <path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L12 14.8 8 16l1.2-4 9.2-9.4Z" />
    </svg>
  );
}

/**
 * The floating contact button (owner, 2026-12-17): a round support button that
 * opens two round buttons, "Chat on WhatsApp" (the chat link, new tab) and
 * "Send us a request" (the request form, full screen on phones), and turns
 * into a close button while they show.
 */
export function ContactLauncher({ href, logo }: { href: string; logo: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [form, setForm] = useState(false);
  // A fresh form each time it opens after a request was sent.
  const [formKey, setFormKey] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setMenu(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  // Round icon buttons only (owner, 2026-12-17); the name is in aria-label and the hover tooltip.
  const round =
    "flex size-12 items-center justify-center rounded-full text-white shadow-lg ring-4 shadow-deep/25 ring-white/70 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep active:scale-95";

  return (
    <>
      <div
        ref={box}
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-3 sm:right-6 sm:bottom-6 print:hidden"
      >
        {menu ? (
          <div id="contact-menu" className="flex flex-col items-center gap-3">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp (opens in a new tab)"
              title="Chat on WhatsApp"
              className={`${round} bg-[#25d366] hover:bg-[#1ebe5b]`}
              onClick={() => setMenu(false)}
            >
              {logo}
            </a>
            <button
              type="button"
              aria-label="Send us a request"
              title="Send us a request"
              className={`${round} bg-gold hover:brightness-110`}
              onClick={() => {
                setMenu(false);
                setForm(true);
              }}
            >
              <RequestIcon />
            </button>
          </div>
        ) : null}
        <button
          ref={toggle}
          type="button"
          aria-expanded={menu}
          aria-controls="contact-menu"
          aria-label={menu ? "Close contact options" : "Contact us: WhatsApp chat or a request"}
          title={menu ? "Close" : "Need help?"}
          onClick={() => setMenu((open) => !open)}
          className="flex size-14 items-center justify-center rounded-full bg-deep text-white shadow-lg ring-4 shadow-deep/25 ring-white/70 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep active:scale-95"
        >
          {menu ? <CloseIcon width={26} height={26} aria-hidden /> : <SupportIcon />}
        </button>
      </div>
      <Dialog
        open={form}
        onClose={() => setForm(false)}
        title="Send us a request"
        // Full screen on phones; a box from the small breakpoint up.
        className="hc-no-scrollbar overflow-x-hidden max-sm:m-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-screen max-sm:rounded-none sm:max-h-[90dvh] sm:w-[min(36rem,calc(100vw-2rem))]"
      >
        <RequestForm
          key={formKey}
          onDone={() => {
            setForm(false);
            setFormKey((n) => n + 1);
          }}
        />
      </Dialog>
    </>
  );
}
