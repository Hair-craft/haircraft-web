"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { RequestForm } from "./request-form";

/**
 * The floating WhatsApp button (owner, 2026-12-17): it opens a small menu,
 * "Chat on WhatsApp" (the chat link, new tab) or "Send us a request" (the
 * request form, full screen on phones).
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

  const item =
    "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:outline-deep";

  return (
    <>
      <div
        ref={box}
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6 print:hidden"
      >
        {menu ? (
          <div
            id="contact-menu"
            className="w-64 rounded-3xl bg-white p-2 text-deep shadow-2xl ring-1 shadow-deep/20 ring-line"
          >
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={item}
              onClick={() => setMenu(false)}
            >
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-full bg-[#25d366] text-white"
              >
                <span className="scale-75">{logo}</span>
              </span>
              <span>
                Chat on WhatsApp
                <span className="block text-xs font-normal text-muted">Opens in a new tab</span>
              </span>
            </a>
            <button
              type="button"
              className={item}
              onClick={() => {
                setMenu(false);
                setForm(true);
              }}
            >
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-full bg-deep text-base text-white"
              >
                ✎
              </span>
              <span>
                Send us a request
                <span className="block text-xs font-normal text-muted">
                  Exchange, order, delivery or payment
                </span>
              </span>
            </button>
          </div>
        ) : null}
        <button
          ref={toggle}
          type="button"
          aria-expanded={menu}
          aria-controls="contact-menu"
          aria-label={menu ? "Close contact options" : "Contact us: WhatsApp chat or a request"}
          onClick={() => setMenu((open) => !open)}
          className="group relative flex size-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg ring-4 shadow-deep/25 ring-white/70 transition hover:scale-105 hover:bg-[#1ebe5b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep active:scale-95"
        >
          {logo}
          {/* A label beside it on hover, for people with a mouse. */}
          {!menu ? (
            <span
              aria-hidden
              className="pointer-events-none absolute right-full mr-3 hidden rounded-full bg-deep px-3.5 py-1.5 text-sm font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 sm:block"
            >
              Chat with us
            </span>
          ) : null}
        </button>
      </div>
      <Dialog
        open={form}
        onClose={() => setForm(false)}
        title="Send us a request"
        // Full screen on phones; a box from the small breakpoint up.
        className="max-sm:m-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-screen max-sm:rounded-none sm:max-h-[90dvh] sm:w-[min(36rem,calc(100vw-2rem))]"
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
