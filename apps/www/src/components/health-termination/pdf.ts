import { PDFDocument, rgb, LineCapStyle, type PDFFont } from "@cantoo/pdf-lib";
import * as fontkit from "fontkit";
import {
  healthTerminationSchema,
  type HealthTermination,
} from "@coverview/api-client/health-termination";
import { healthTermination as copy } from "../../content/fr/health-termination";
import { letterContent } from "./letter";
import fontUrl from "../../assets/termination-font.ttf?url";

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && font.widthOfTextAtSize(`${line} ${word}`, size) > width) {
      lines.push(line);
      line = "";
    }
    // Long names, policy numbers and emails must also wrap, never clip or truncate.
    for (const character of `${line ? " " : ""}${word}`) {
      if (font.widthOfTextAtSize(line + character, size) > width) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function createTerminationPdf(input: HealthTermination) {
  const data = healthTerminationSchema.parse(input);
  const response = await fetch(fontUrl, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("PDF_FONT_UNAVAILABLE");
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Disable optional ligatures: the supplied Lausanne font maps fi/fl glyphs incorrectly
  // when embedded, affecting both spacing and the selectable text of the letter.
  const font = await pdf.embedFont(await response.arrayBuffer(), {
    features: { liga: false, clig: false },
  });
  const letter = letterContent(data, data.issuedOn);
  const characters = new Set(font.getCharacterSet());
  const allText = [
    ...letter.sender,
    ...letter.recipient,
    letter.date,
    letter.subject,
    letter.reference,
    ...letter.paragraphs,
    letter.name,
  ].join(" ");
  if ([...allText].some((character) => !characters.has(character.codePointAt(0)!)))
    throw new Error("PDF_CHARACTER_UNSUPPORTED");
  const page = pdf.addPage([595.28, 841.89]);
  const ink = rgb(0.1, 0.12, 0.16);
  function text(value: string, x: number, y: number, width: number, size = 10.5, leading = 15) {
    for (const line of wrap(value, font, size, width)) {
      page.drawText(line, { x, y, size, font, color: ink });
      y -= leading;
    }
    return y;
  }
  let senderY = 785,
    recipientY = 785;
  for (const line of letter.sender) senderY = text(line, 54, senderY, 220, 10, 14);
  for (const line of letter.recipient) recipientY = text(line, 325, recipientY, 216, 10, 14);
  let y = Math.min(senderY, recipientY) - 32;
  y = text(letter.date, 54, y, 487) - 28;
  y = text(letter.subject, 54, y, 487, 13, 18) - 8;
  y = text(letter.reference, 54, y, 487, 10, 14) - 24;
  for (const paragraph of letter.paragraphs) y = text(paragraph, 54, y, 487) - 16;
  const nameLines = wrap(letter.name, font, 10.5, 487);
  if (y - 67 - nameLines.length * 15 < 48) throw new Error("PDF_LAYOUT_OVERFLOW");
  const points = data.drawing.flat();
  const minX = Math.min(...points.map((p) => p[0])),
    maxX = Math.max(...points.map((p) => p[0]));
  const minY = Math.min(...points.map((p) => p[1])),
    maxY = Math.max(...points.map((p) => p[1]));
  const scale = Math.min(165 / ((maxX - minX) * 3), 48 / (maxY - minY));
  for (const stroke of data.drawing)
    for (let i = 1; i < stroke.length; i++) {
      const a = stroke[i - 1]!,
        b = stroke[i]!;
      page.drawLine({
        start: { x: 54 + (a[0] - minX) * 3 * scale, y: y - 50 + (maxY - a[1]) * scale },
        end: { x: 54 + (b[0] - minX) * 3 * scale, y: y - 50 + (maxY - b[1]) * scale },
        thickness: 1.15,
        color: ink,
        lineCap: LineCapStyle.Round,
      });
    }
  text(letter.name, 54, y - 67, 487);
  pdf.setTitle(copy.document.pdfTitle);
  pdf.setLanguage("fr-CH");
  pdf.setCreator("CoverView");
  return new Blob([(await pdf.save()).slice().buffer], { type: "application/pdf" });
}
