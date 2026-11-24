import { readFile } from "node:fs/promises";
import { PDFDocument, rgb, LineCapStyle } from "@cantoo/pdf-lib";
import * as fontkit from "fontkit";
import { lsa45Template, lsa45SubmitSchema, lsa45FullName } from "@coverview/contracts/public-lsa45";
import { fingerprint, type Lsa45Row } from "./lsa45.repository.js";

async function asset(name: string) {
  // esbuild copies assets next to the bundle; source execution resolves from this module.
  try {
    return await readFile(new URL(`./assets/${name}`, import.meta.url));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return readFile(new URL(`../../../assets/${name}`, import.meta.url));
  }
}
export async function createSignedLsa45(
  row: Pick<Lsa45Row, "id" | "payload" | "signed_at" | "submit_hash">,
) {
  const source = await asset("lsa45.pdf");
  if (fingerprint(source) !== lsa45Template.sha256) throw new Error("LSA45_TEMPLATE_CHANGED");
  const payload = lsa45SubmitSchema.parse(row.payload);
  const pdf = await PDFDocument.load(source, { updateMetadata: false });
  if (pdf.getPageCount() !== 2) throw new Error("LSA45_TEMPLATE_PAGES");
  pdf.registerFontkit(fontkit);
  // Embed the complete TrueType font: the upstream WOFF2 subsetter drops outlines.
  const font = await pdf.embedFont(await asset("lsa45-font.ttf"));
  const page = pdf.getPage(1);
  const fullName = lsa45FullName(payload);
  // Original second page, bottom-left PDF coordinates: client line x96..292/y159;
  // signature line x303..468/y159. Keep the supplied legal text and footer untouched.
  const spaces = [...fullName.matchAll(/ /g)].map((match) => match.index);
  const midpoint = spaces.sort(
    (a, b) => Math.abs(a - fullName.length / 2) - Math.abs(b - fullName.length / 2),
  )[0];
  const names =
    font.widthOfTextAtSize(fullName, 10) <= 190 || midpoint === undefined
      ? [fullName]
      : payload.fullName === undefined
        ? [payload.lastName!, payload.firstName!]
        : [fullName.slice(0, midpoint), fullName.slice(midpoint + 1)];
  names.forEach((name, index) =>
    page.drawText(name, {
      x: 96,
      y: names.length === 1 ? 170 : 185 - index * 15,
      size: Math.min(11, 190 / font.widthOfTextAtSize(name, 1)),
      font,
      color: rgb(0.09, 0.12, 0.2),
    }),
  );
  const points = payload.drawing.flat();
  const minX = Math.min(...points.map((p) => p[0])),
    maxX = Math.max(...points.map((p) => p[0]));
  const minY = Math.min(...points.map((p) => p[1])),
    maxY = Math.max(...points.map((p) => p[1]));
  // Signature pad is 3:1. Crop whitespace, preserve that physical aspect ratio, then fit.
  const scale = Math.min(154 / ((maxX - minX) * 3), 36 / (maxY - minY));
  const x = 308 + (154 - (maxX - minX) * 3 * scale) / 2;
  const y = 166 + (36 - (maxY - minY) * scale) / 2;
  for (const stroke of payload.drawing)
    for (let i = 1; i < stroke.length; i++) {
      const a = stroke[i - 1]!,
        b = stroke[i]!;
      page.drawLine({
        start: { x: x + (a[0] - minX) * 3 * scale, y: y + (maxY - a[1]) * scale },
        end: { x: x + (b[0] - minX) * 3 * scale, y: y + (maxY - b[1]) * scale },
        thickness: 1.1,
        color: rgb(0.04, 0.09, 0.2),
        lineCap: LineCapStyle.Round,
      });
    }
  const date = new Intl.DateTimeFormat("fr-CH", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/Zurich",
  }).format(row.signed_at);
  page.drawText(`Genève, le ${date}`, { x: 96, y: 135, size: 10, font });
  page.drawText(`Référence : ${row.id}`, {
    x: 96,
    y: 116,
    size: 7,
    font,
    color: rgb(0.35, 0.38, 0.43),
  });
  const receipt = {
    id: row.id,
    ...(payload.fullName === undefined ? {} : { fullName }),
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    place: "Genève",
    signedAt: row.signed_at.toISOString(),
    timeZone: "Europe/Zurich",
    version: payload.version,
    sourceHash: payload.sourceHash,
    accepted: payload.accepted,
    drawing: payload.drawing,
    submissionHash: row.submit_hash,
  };
  await pdf.attach(Buffer.from(JSON.stringify(receipt, null, 2)), "recu-lsa45.json", {
    mimeType: "application/json",
    creationDate: row.signed_at,
    modificationDate: row.signed_at,
  });
  pdf.setCreationDate(row.signed_at);
  pdf.setModificationDate(row.signed_at);
  pdf.setTitle("LSA 45 · CoverView · Document signé");
  return Buffer.from(await pdf.save({ useObjectStreams: false }));
}
