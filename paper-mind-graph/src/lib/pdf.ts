/**
 * Client-side PDF text extraction (pdf.js).
 * Runs entirely in the browser so no file ever needs to be uploaded raw.
 */

export interface ExtractedPdf {
  text: string;
  pageCount: number;
  /** Text of each page, used by Mithra to cite page numbers. */
  pages: string[];
}

const MAX_CHARS = 180_000;

export async function extractPdfText(
  file: File,
  onProgress?: (ratio: number) => void,
): Promise<ExtractedPdf> {
  const pdfjs = await import("pdfjs-dist");
  // Vite-friendly worker resolution.
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buffer = await file.arrayBuffer();
  let doc;
  try {
    doc = await pdfjs.getDocument({
      data: new Uint8Array(buffer),
      // Accept papers produced by any typesetter, including ones with
      // unusual embedded fonts, XFA forms or broken cross-reference tables.
      disableFontFace: true,
      useSystemFonts: true,
      stopAtErrors: false,
    }).promise;
  } catch {
    throw new Error(
      "This PDF could not be opened. If it is password-protected, please remove the protection and upload it again.",
    );
  }

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    let text = "";
    try {
      const page = await doc.getPage(i);
      // includeMarkedContent keeps text inside tables and figure captions.
      const content = await page.getTextContent({ includeMarkedContent: true });
      text = content.items
        .map((item) => {
          if (!("str" in item)) return "";
          return item.hasEOL ? `${item.str}\n` : item.str;
        })
        .join(" ")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    } catch {
      // A single unreadable page must not fail the whole paper.
      text = "";
    }
    pages.push(text);
    onProgress?.(i / doc.numPages);
  }

  const readable = pages.filter((p) => p.replace(/\s/g, "").length > 40).length;
  const total = pages.join("").replace(/\s/g, "").length;

  if (total < 200 || readable === 0) {
    throw new Error(
      "We couldn't read any text from this PDF — it looks like a scanned or image-only paper. Please upload a PDF that contains selectable text.",
    );
  }

  let text = pages.map((p, i) => `\n\n[Page ${i + 1}]\n${p}`).join("");
  if (text.length > MAX_CHARS) text = `${text.slice(0, MAX_CHARS)}\n\n[Truncated]`;

  return { text, pageCount: doc.numPages, pages };
}
