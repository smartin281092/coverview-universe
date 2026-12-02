import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  PDFName,
  PDFNumber,
  PDFOptionList,
  PDFRef,
  PDFStream,
  PDFTextField,
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  type PDFPage,
} from "@cantoo/pdf-lib";
import type { SignatureZone, SharedPdfSubmit } from "@coverview/contracts/shared-pdf";
import { SharedPdfError } from "./shared-pdf.repository.js";

// The prepared copy never carries scripts, automatic actions, attachments, forms,
// digital signatures or annotations: only what a reader sees on the page.
const ACTIVE_KEYS = new Set([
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
  "Annots",
]);
// Annotations whose appearance is part of the visible page. Notes, links, popups,
// media and attachments are dropped, as before.
const DRAWN_ANNOTATIONS = new Set([
  "Widget",
  "FreeText",
  "Line",
  "Square",
  "Circle",
  "Polygon",
  "PolyLine",
  "Highlight",
  "Underline",
  "Squiggly",
  "StrikeOut",
  "Stamp",
  "Caret",
  "Ink",
  "Watermark",
]);
const HIDDEN = 2,
  NO_VIEW = 32;

function numbers(value: unknown, length: number) {
  if (!(value instanceof PDFArray) || value.size() !== length) return undefined;
  const result = Array.from({ length }, (_, index) => {
    const item = value.lookup(index);
    return item instanceof PDFNumber ? item.asNumber() : Number.NaN;
  });
  return result.every(Number.isFinite) ? result : undefined;
}

function isTrue(value: unknown) {
  return value instanceof PDFBool && value.asBoolean();
}

function containsActiveContent(object: unknown, depth = 0): boolean {
  if (depth > 32) return true;
  if (object instanceof PDFStream) return containsActiveContent(object.dict, depth + 1);
  if (object instanceof PDFDict)
    return object
      .entries()
      .some(
        ([key, value]) =>
          ACTIVE_KEYS.has(key.decodeText()) || containsActiveContent(value, depth + 1),
      );
  if (object instanceof PDFArray)
    return object.asArray().some((value) => containsActiveContent(value, depth + 1));
  return false;
}

// Fields saved without an appearance (or flagged NeedAppearances) only show their
// value once a viewer draws it, so draw it here before flattening.
function refreshFieldAppearances(doc: PDFDocument) {
  const acroForm = doc.catalog.getAcroForm();
  if (!acroForm) return;
  if (acroForm.dict.has(PDFName.of("XFA"))) {
    // A pure XFA form has no page content to sign; a hybrid one falls back to its fields.
    if (acroForm.getAllFields().length === 0) throw new SharedPdfError("PDF_DYNAMIC_FORM", 422);
    acroForm.dict.delete(PDFName.of("XFA"));
  }
  const form = doc.getForm();
  if (isTrue(acroForm.dict.lookup(PDFName.of("NeedAppearances"))))
    for (const field of form.getFields())
      if (
        field instanceof PDFTextField ||
        field instanceof PDFDropdown ||
        field instanceof PDFOptionList
      )
        form.markFieldAsDirty(field.ref);
  form.updateFieldAppearances();
}

function normalAppearance(doc: PDFDocument, annotation: PDFDict) {
  const appearances = annotation.lookup(PDFName.of("AP"));
  if (!(appearances instanceof PDFDict)) return undefined;
  let entry = appearances.get(PDFName.of("N"));
  let resolved = doc.context.lookup(entry);
  if (resolved instanceof PDFDict) {
    // Check boxes and radio buttons keep one appearance per state.
    const state = annotation.lookup(PDFName.of("AS"));
    if (!(state instanceof PDFName)) return undefined;
    entry = resolved.get(state);
    resolved = doc.context.lookup(entry);
  }
  if (!(resolved instanceof PDFStream)) return undefined;
  return {
    ref: entry instanceof PDFRef ? entry : doc.context.register(resolved),
    stream: resolved,
  };
}

// Draws each visible annotation into the page content (PDF 32000-1, 12.5.5), then
// removes every annotation and page action.
function flattenAnnotations(doc: PDFDocument, page: PDFPage) {
  const annotations = page.node.Annots();
  for (let index = 0; index < (annotations?.size() ?? 0); index++) {
    const annotation = annotations!.lookup(index);
    if (!(annotation instanceof PDFDict)) continue;
    const subtype = annotation.lookup(PDFName.of("Subtype"));
    const flags = annotation.lookup(PDFName.of("F"));
    if (
      !(subtype instanceof PDFName) ||
      !DRAWN_ANNOTATIONS.has(subtype.decodeText()) ||
      (flags instanceof PDFNumber && flags.asNumber() & (HIDDEN | NO_VIEW))
    )
      continue;
    const rect = numbers(annotation.lookup(PDFName.of("Rect")), 4);
    if (!rect) throw new SharedPdfError("PDF_INVALID", 422);
    const left = Math.min(rect[0]!, rect[2]!),
      bottom = Math.min(rect[1]!, rect[3]!),
      width = Math.abs(rect[2]! - rect[0]!),
      height = Math.abs(rect[3]! - rect[1]!);
    // Zero-size rectangles hold invisible fields, such as an invisible digital signature.
    if (width === 0 || height === 0) continue;
    const appearance = normalAppearance(doc, annotation);
    if (!appearance) {
      // An empty field or an unchecked box draws nothing; any other visible mark would be lost.
      if (subtype.decodeText() === "Widget") continue;
      throw new SharedPdfError("PDF_FLATTEN_FAILED", 422);
    }
    const { dict } = appearance.stream;
    const bbox = numbers(dict.lookup(PDFName.of("BBox")), 4);
    const rawMatrix = dict.lookup(PDFName.of("Matrix"));
    const matrix = rawMatrix === undefined ? [1, 0, 0, 1, 0, 0] : numbers(rawMatrix, 6);
    const kind = dict.lookup(PDFName.of("Subtype"));
    if (!bbox || !matrix || (kind !== undefined && kind !== PDFName.of("Form")))
      throw new SharedPdfError("PDF_FLATTEN_FAILED", 422);
    const [a, b, c, d, e, f] = matrix as [number, number, number, number, number, number];
    const corners = [
      [bbox[0]!, bbox[1]!],
      [bbox[2]!, bbox[1]!],
      [bbox[0]!, bbox[3]!],
      [bbox[2]!, bbox[3]!],
    ].map(([x, y]) => [a * x! + c * y! + e, b * x! + d * y! + f] as const);
    const minX = Math.min(...corners.map(([x]) => x)),
      minY = Math.min(...corners.map(([, y]) => y)),
      boxWidth = Math.max(...corners.map(([x]) => x)) - minX,
      boxHeight = Math.max(...corners.map(([, y]) => y)) - minY;
    if (boxWidth <= 0 || boxHeight <= 0) continue;
    dict.set(PDFName.of("Type"), PDFName.of("XObject"));
    dict.set(PDFName.of("Subtype"), PDFName.of("Form"));
    const scaleX = width / boxWidth,
      scaleY = height / boxHeight;
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(
        scaleX,
        0,
        0,
        scaleY,
        left - minX * scaleX,
        bottom - minY * scaleY,
      ),
      drawObject(page.node.newXObject("Flat", appearance.ref)),
      popGraphicsState(),
    );
  }
  // Removed before the pages are copied, so nothing they reference reaches the copy.
  for (const key of ["Annots", "AA", "B"]) page.node.delete(PDFName.of(key));
}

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
  // Dynamic XFA forms are drawn by the viewer: their pages hold nothing to sign.
  if (isTrue(source.catalog.lookup(PDFName.of("NeedsRendering"))))
    throw new SharedPdfError("PDF_DYNAMIC_FORM", 422);
  // Forms, filled answers and existing signatures become static page content.
  try {
    refreshFieldAppearances(source);
    for (const page of source.getPages()) flattenAnnotations(source, page);
  } catch (error) {
    if (error instanceof SharedPdfError) throw error;
    throw new SharedPdfError("PDF_FLATTEN_FAILED", 422);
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
    clean.addPage(page);
  }
  for (const [, object] of clean.context.enumerateIndirectObjects())
    if (containsActiveContent(object)) throw new SharedPdfError("PDF_ACTIVE_CONTENT", 422);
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
