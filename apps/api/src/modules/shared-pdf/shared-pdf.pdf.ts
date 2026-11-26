import { PDFDocument, PDFName, PDFDict, rgb } from "@cantoo/pdf-lib";
import type { SignatureZone, SharedPdfSubmit } from "@coverview/contracts/shared-pdf";
import { SharedPdfError } from "./shared-pdf.repository.js";

export async function prepareSharedPdf(bytes: Buffer) {
  if (bytes.length > 10 * 1024 * 1024 || !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
    throw new SharedPdfError("PDF_INVALID", 422);
  let source: PDFDocument;
  try {
    source = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
  } catch {
    throw new SharedPdfError("PDF_INVALID", 422);
  }
  if (
    source.isEncrypted ||
    source.getPageCount() < 1 ||
    source.getPageCount() > 30 ||
    source.context.enumerateIndirectObjects().length > 30000
  )
    throw new SharedPdfError("PDF_INVALID", 422);
  // Reject active content and existing digital signatures, including indirect actions.
  const forbidden = new Set([
    "JavaScript",
    "JS",
    "Launch",
    "EmbeddedFiles",
    "RichMedia",
    "XFA",
    "AcroForm",
    "OpenAction",
    "AA",
    "ByteRange",
  ]);
  for (const [, object] of source.context.enumerateIndirectObjects()) {
    if (object instanceof PDFDict && object.keys().some((key) => forbidden.has(key.decodeText())))
      throw new SharedPdfError("PDF_ACTIVE_CONTENT", 422);
  }
  const clean = await PDFDocument.create();
  clean.setCreationDate(new Date(0));
  clean.setModificationDate(new Date(0));
  const pages = await clean.copyPages(source, source.getPageIndices());
  for (const page of pages) {
    const crop = page.getCropBox();
    const rotation = ((page.getRotation().angle % 360) + 360) % 360;
    if (
      ![0, 90, 180, 270].includes(rotation) ||
      ![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) ||
      crop.width < 20 ||
      crop.height < 20 ||
      crop.width > 4000 ||
      crop.height > 4000
    )
      throw new SharedPdfError("PDF_INVALID", 422);
    // Only static page content is shared. Links, comments and widgets are removed.
    page.node.delete(PDFName.of("Annots"));
    page.node.delete(PDFName.of("AA"));
    clean.addPage(page);
  }
  return { bytes: Buffer.from(await clean.save({ useObjectStreams: false })), pages: pages.length };
}

export async function signSharedPdf(
  bytes: Buffer,
  zone: SignatureZone,
  drawing: SharedPdfSubmit["drawing"],
  signedAt: Date,
) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const page = doc.getPage(zone.page - 1),
    crop = page.getCropBox(),
    rotation = ((page.getRotation().angle % 360) + 360) % 360;
  const dw = rotation % 180 ? crop.height : crop.width,
    dh = rotation % 180 ? crop.width : crop.height;
  const points = drawing.flat(),
    xs = points.map((p) => p[0] * 3),
    ys = points.map((p) => p[1]);
  const left = Math.min(...xs),
    top = Math.min(...ys),
    width = Math.max(...xs) - left,
    height = Math.max(...ys) - top;
  const inset = Math.min(zone.width * dw, zone.height * dh) * 0.08;
  const scale = Math.min(
    (zone.width * dw - 2 * inset) / width,
    (zone.height * dh - 2 * inset) / height,
  );
  const ox = zone.x * dw + (zone.width * dw - width * scale) / 2,
    oy = zone.y * dh + (zone.height * dh - height * scale) / 2;
  function point(p: [number, number]) {
    const u = (ox + (p[0] * 3 - left) * scale) / dw,
      v = (oy + (p[1] - top) * scale) / dh;
    const [x, y] =
      rotation === 90
        ? [crop.x + v * crop.width, crop.y + u * crop.height]
        : rotation === 180
          ? [crop.x + (1 - u) * crop.width, crop.y + v * crop.height]
          : rotation === 270
            ? [crop.x + (1 - v) * crop.width, crop.y + (1 - u) * crop.height]
            : [crop.x + u * crop.width, crop.y + (1 - v) * crop.height];
    return { x, y };
  }
  for (const stroke of drawing)
    for (let i = 1; i < stroke.length; i++)
      page.drawLine({
        start: point(stroke[i - 1]!),
        end: point(stroke[i]!),
        thickness: Math.max(0.55, Math.min(1.5, scale * 0.012)),
        color: rgb(0.09, 0.16, 0.25),
        lineCap: 1,
      });
  doc.setProducer("CoverView");
  doc.setModificationDate(signedAt);
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}
