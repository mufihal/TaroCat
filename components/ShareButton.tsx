"use client";
import { useState } from "react";

export default function ShareButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const share = async () => {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text }); return; }
      catch (e) { if ((e as DOMException).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setState("copied"); setTimeout(() => setState("idle"), 2500); }
    catch { setState("manual"); }
  };
  return (
    <>
      <button type="button" className="btn soft" onClick={share}>{state === "copied" ? "Hasil tersalin" : "Bagikan hasil"}</button>
      <span className="sr" role="status">{state === "copied" ? "Hasil tersalin, siap ditempel." : ""}</span>
      {state === "manual" && (
        <label className="manual">Salin teks ini untuk membagikannya:
          <textarea readOnly rows={5} value={text} onFocus={(e) => e.currentTarget.select()} autoFocus />
        </label>
      )}
    </>
  );
}
