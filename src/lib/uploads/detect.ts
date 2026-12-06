import type { DetectedFormat } from "./constants";

/**
 * Identify a file by its content ("magic bytes"), never by its name or the
 * browser-supplied MIME type, both of which are attacker-controlled.
 */
export function detectFormat(bytes: Uint8Array): DetectedFormat | null {
  if (bytes.length < 4) return null;
  const b = bytes;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (
    b.length >= 8 &&
    b[0] === 0x89 &&
    b[1] === 0x50 &&
    b[2] === 0x4e &&
    b[3] === 0x47 &&
    b[4] === 0x0d &&
    b[5] === 0x0a &&
    b[6] === 0x1a &&
    b[7] === 0x0a
  ) {
    return "png";
  }
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "webp";
  if (ascii(b, 0, 5) === "%PDF-") return "pdf";
  if (looksLikeSvg(b)) return "svg";
  return null;
}

function ascii(b: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...b.subarray(start, end));
}

function looksLikeSvg(bytes: Uint8Array): boolean {
  const head = bytes.subarray(0, 4096);
  if (head.includes(0)) return false; // binary data
  let text = new TextDecoder("utf-8", { fatal: false }).decode(head);
  text = text.replace(/^﻿/, "");
  // Skip XML declaration, comments, processing instructions and a DOCTYPE.
  for (let i = 0; i < 20; i++) {
    const trimmed = text.trimStart();
    const next = trimmed
      .replace(/^<\?[\s\S]*?\?>/, "")
      .replace(/^<!--[\s\S]*?-->/, "")
      .replace(/^<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/i, "");
    if (next === trimmed) {
      text = trimmed;
      break;
    }
    text = next;
  }
  return /^<svg[\s>]/i.test(text);
}
