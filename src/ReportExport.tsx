// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { exportBytes } from "./Charts";
export function ReportExport({ title }: { title: string }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [preview, setPreview] = useState("");
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function save(view = false) {
    setBusy(true);
    setMessage("");
    try {
      await document.fonts.ready;
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const bytes = await invoke<ArrayBuffer>("report_pdf");
      const pdf = await PDFDocument.load(bytes);
      pdf.setAuthor("Atharv Hatwar");
      pdf.setCreator("Trikaal");
      pdf.setProducer("Trikaal");
      pdf.setTitle(title + " · Trikaal Kundli");
      pdf.setSubject("Astrology and numerology chart study");
      const font = await pdf.embedFont(StandardFonts.Helvetica),
        pages = pdf.getPages();
      pages.forEach((page, i) =>
        page.drawText(
          "TRIKAAL   /   Atharv Hatwar                                      " +
            (i + 1) +
            " / " +
            pages.length,
          { x: 34, y: 17, font, size: 8, color: rgb(0.28, 0.24, 0.33) },
        ),
      );
      const result = await pdf.save();
      if (view) {
        setPreview(
          URL.createObjectURL(
            new Blob([new Uint8Array(result)], { type: "application/pdf" }),
          ),
        );
        setMessage(pages.length + " pages");
        return;
      }
      const saved = await exportBytes("pdf", result);
      setMessage(saved ? "PDF saved." : "Save cancelled.");
    } catch {
      setMessage(
        "The report could not be exported. Try Print for the Windows print dialog.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="print-control">
      <button disabled={busy} onClick={() => save()}>
        {busy ? "Preparing PDF…" : "Export PDF"}
      </button>{" "}
      <button disabled={busy} onClick={() => save(true)}>
        Preview PDF
      </button>{" "}
      <button onClick={() => window.print()}>Print</button>
      <small role="status">{message}</small>
      {preview && (
        <div>
          <button onClick={() => setPreview("")}>Close preview</button>
          <iframe
            title="PDF preview"
            src={preview}
            style={{ width: "100%", height: "65vh", border: 0 }}
          />
        </div>
      )}
    </div>
  );
}
