"use client";

import { useState } from "react";
import { RequestForm } from "./request-form";

/**
 * The request form on the contact page (owner, 2026-12-17): the same form as
 * the floating button's "Send us a request", shown in the page. After sending,
 * "Send another request" brings back an empty form.
 */
export function ContactRequestSection() {
  const [formKey, setFormKey] = useState(0);
  return (
    <section
      aria-labelledby="request"
      className="mt-12 rounded-2xl border border-line bg-white/60 p-5 md:p-8"
      data-testid="contact-request"
    >
      <h2 id="request" className="scroll-mt-28 font-display text-2xl md:text-3xl">
        Send us a request
      </h2>
      <div className="mt-4">
        <RequestForm
          key={formKey}
          doneLabel="Send another request"
          onDone={() => setFormKey((n) => n + 1)}
        />
      </div>
    </section>
  );
}
