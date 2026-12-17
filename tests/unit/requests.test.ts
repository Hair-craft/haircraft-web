import { describe, expect, it } from "vitest";
import {
  checkRequest,
  fileProblem,
  fileSize,
  mediaKindOf,
  REQUEST_ISSUES,
} from "@/lib/requests/rules";

/** The request form behind the WhatsApp button (owner, 2026-12-17). */
const fields = {
  name: "Meera Iyer",
  phone: "98123 45678",
  email: "meera@example.com",
  issue: "ORDER",
  orderNumber: "HC-105144",
  message: "Where is my parcel?",
};
const none = { images: 0, videos: 0, uploading: 0 };
const MB = 1024 * 1024;

describe("the request form", () => {
  it("offers the issues, in the owner's words", () => {
    expect(REQUEST_ISSUES.map((i) => i.label)).toEqual([
      "Payment related",
      "Exchange",
      "Order",
      "Delivery issue",
      "Enquiry related",
      "Other",
    ]);
  });

  it("accepts a complete request", () => {
    expect(checkRequest(fields, none)).toEqual({});
    expect(checkRequest({ ...fields, phone: "+91 98123-45678" }, none)).toEqual({});
  });

  it("names each missing or wrong field", () => {
    expect(
      checkRequest(
        { name: " ", phone: "12345", email: "nope", issue: "", orderNumber: "", message: "" },
        none,
      ),
    ).toEqual({
      name: "Enter your name.",
      phone: "Enter an Indian mobile number, e.g. 98123 45678.",
      email: "Enter a valid email address.",
      issue: "Choose what your request is about.",
      orderNumber: "Enter your order number.",
      message: "Tell us what happened.",
    });
  });

  it("needs the order number except for payment, enquiry and other questions", () => {
    expect(checkRequest({ ...fields, orderNumber: "" }, none).orderNumber).toBeDefined();
    expect(
      checkRequest({ ...fields, issue: "DELIVERY", orderNumber: "" }, none).orderNumber,
    ).toBeDefined();
    for (const issue of ["PAYMENT", "ENQUIRY", "OTHER"])
      expect(checkRequest({ ...fields, issue, orderNumber: "" }, none)).toEqual({});
  });

  it("needs photos and a video only for an exchange", () => {
    for (const issue of ["PAYMENT", "ORDER", "DELIVERY", "ENQUIRY", "OTHER"])
      expect(checkRequest({ ...fields, issue }, none).media).toBeUndefined();
    expect(checkRequest({ ...fields, issue: "EXCHANGE" }, none).media).toBeDefined();
  });

  it("needs 3 photos and 1 video for an exchange, and finished uploads", () => {
    const exchange = { ...fields, issue: "EXCHANGE" };
    expect(checkRequest(exchange, { images: 2, videos: 1, uploading: 0 }).media).toContain(
      "you have 2 photos and 1 video",
    );
    expect(checkRequest(exchange, { images: 3, videos: 0, uploading: 0 }).media).toContain(
      "at least 3 photos and 1 video",
    );
    expect(checkRequest(exchange, { images: 3, videos: 1, uploading: 0 })).toEqual({});
    expect(checkRequest(fields, { images: 1, videos: 0, uploading: 1 }).media).toContain(
      "finish uploading",
    );
  });

  it("tells photos from videos and refuses other files", () => {
    expect(mediaKindOf({ name: "a.JPG", type: "" })).toBe("IMAGE");
    expect(mediaKindOf({ name: "IMG_1.HEIC", type: "image/heic" })).toBe("IMAGE");
    expect(mediaKindOf({ name: "clip.mov", type: "video/quicktime" })).toBe("VIDEO");
    expect(mediaKindOf({ name: "doc.pdf", type: "application/pdf" })).toBeNull();
  });

  it("checks sizes and counts before uploading", () => {
    const have = { images: 0, videos: 0 };
    expect(fileProblem({ name: "a.jpg", type: "image/jpeg", size: 2 * MB }, have)).toBeNull();
    expect(fileProblem({ name: "a.jpg", type: "image/jpeg", size: 11 * MB }, have)).toBe(
      "a.jpg is over 10 MB.",
    );
    expect(fileProblem({ name: "v.mp4", type: "video/mp4", size: 51 * MB }, have)).toContain(
      "over 50 MB",
    );
    expect(
      fileProblem({ name: "a.jpg", type: "image/jpeg", size: MB }, { images: 8, videos: 0 }),
    ).toBe("You can add up to 8 photos.");
    expect(
      fileProblem({ name: "v.mp4", type: "video/mp4", size: MB }, { images: 0, videos: 2 }),
    ).toBe("You can add up to 2 videos.");
    expect(fileProblem({ name: "x.gif", type: "image/gif", size: 1 }, have)).toContain(
      "JPG, PNG, WEBP or HEIC",
    );
  });

  it("writes file sizes simply", () => {
    expect(fileSize(300)).toBe("1 KB");
    expect(fileSize(2.45 * MB)).toBe("2.5 MB");
  });
});
