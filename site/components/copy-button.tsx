"use client";

import { useEffect, useState } from "react";
import styles from "./copy-button.module.css";

const LABELS = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<keyof typeof LABELS>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <button type="button" className={styles.button} onClick={copy}>
      <span aria-live="polite">{LABELS[state]}</span>
    </button>
  );
}
