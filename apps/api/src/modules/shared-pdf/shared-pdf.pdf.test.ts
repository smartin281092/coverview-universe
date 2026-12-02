import { describe, expect, it } from "vitest";
import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFString,
  decodePDFRawStream,
  type PDFPage,
} from "@cantoo/pdf-lib";
import { prepareSharedPdf } from "./shared-pdf.pdf.js";

async function save(doc: PDFDocument, updateFieldAppearances = true) {
  return Buffer.from(await doc.save({ useObjectStreams: false, updateFieldAppearances }));
}

// Every decoded stream of the prepared copy: page contents and drawn appearances.
async function streams(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  return doc.context
    .enumerateIndirectObjects()
    .filter(([, object]) => object instanceof PDFRawStream)
    .map(([, object]) =>
      Buffer.from(decodePDFRawStream(object as PDFRawStream).decode()).toString("latin1"),
    )
    .join("\n");
}

const hex = (text: string) => Buffer.from(text, "latin1").toString("hex").toUpperCase();

function annotate(
  doc: PDFDocument,
  page: PDFPage,
  entries: Record<string, unknown>,
  appearance?: { content: string; dict?: Record<string, unknown> },
) {
  const AP = appearance
    ? {
        N: doc.context.register(
          doc.context.stream(appearance.content, {
            Type: "XObject",
            Subtype: "Form",
            BBox: [0, 0, 150, 40],
            ...appearance.dict,
          }),
        ),
      }
    : undefined;
  const ref = doc.context.register(
    doc.context.obj({ Type: "Annot", P: page.ref, ...(AP ? { AP } : {}), ...entries } as never),
  );
  page.node.addAnnot(ref);
  return ref;
}

function expectStatic(bytes: Buffer) {
  const raw = bytes.toString("latin1");
  for (const key of ["/AcroForm", "/Annots", "/ByteRange", "/JavaScript", "/JS", "/OpenAction"])
    expect(raw).not.toContain(key);
  expect(raw).not.toMatch(/\/AA\b/u);
}

describe("prepareSharedPdf", () => {
  it("keeps filled answers and ticked boxes as page content", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const form = doc.getForm();
    const name = form.createTextField("name");
    name.setText("Justine Exemple");
    name.addToPage(page, { x: 100, y: 700, width: 220, height: 24 });
    const consent = form.createCheckBox("consent");
    consent.addToPage(page, { x: 100, y: 650, width: 16, height: 16 });
    consent.check();

    const prepared = await prepareSharedPdf(await save(doc));

    expectStatic(prepared.bytes);
    expect(prepared.pages).toBe(1);
    const content = await streams(prepared.bytes);
    expect(content).toContain(hex("Justine Exemple"));
    expect(content.match(/\/Flat[^\s]* Do/gu)?.length).toBeGreaterThanOrEqual(2);
  });

  it("draws values saved without appearance when the form asks the viewer to", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const form = doc.getForm();
    const field = form.createTextField("insurer");
    field.setText("Assureur Exemple");
    field.addToPage(page, { x: 100, y: 700, width: 220, height: 24 });
    for (const widget of field.acroField.getWidgets()) widget.dict.delete(PDFName.of("AP"));
    form.acroForm.dict.set(PDFName.of("NeedAppearances"), doc.context.obj(true));

    const prepared = await prepareSharedPdf(await save(doc, false));

    expectStatic(prepared.bytes);
    expect(await streams(prepared.bytes)).toContain(hex("Assureur Exemple"));
  });

  it("accepts an already signed PDF and keeps only the visible signature", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const signature = doc.context.register(
      doc.context.obj({
        Type: "Sig",
        Filter: "Adobe.PPKLite",
        SubFilter: "adbe.pkcs7.detached",
        ByteRange: [0, 100, 200, 300],
        Contents: PDFHexString.of("00".repeat(64)),
      }),
    );
    const widget = annotate(
      doc,
      page,
      {
        Subtype: "Widget",
        FT: "Sig",
        T: PDFString.of("Signature1"),
        V: signature,
        F: 4,
        Rect: [100, 100, 250, 140],
      },
      { content: "0.11 0.22 0.33 rg 0 0 150 40 re f" },
    );
    doc.catalog.set(
      PDFName.of("AcroForm"),
      doc.context.register(doc.context.obj({ Fields: [widget], SigFlags: 3 })),
    );

    const prepared = await prepareSharedPdf(await save(doc));

    expectStatic(prepared.bytes);
    expect(prepared.bytes.toString("latin1")).not.toContain("Adobe.PPKLite");
    const content = await streams(prepared.bytes);
    expect(content).toContain("0.11 0.22 0.33 rg 0 0 150 40 re f");
    expect(content).toContain("1 0 0 1 100 100 cm");
  });

  it("maps offset and rotated appearances onto the annotation rectangle", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    annotate(
      doc,
      page,
      { Subtype: "FreeText", Rect: [100, 100, 250, 140] },
      { content: "0 0 1 rg 10 20 150 40 re f", dict: { BBox: [10, 20, 160, 60] } },
    );
    annotate(
      doc,
      page,
      { Subtype: "Stamp", Rect: [300, 100, 340, 250] },
      { content: "1 0 0 rg 0 0 150 40 re f", dict: { Matrix: [0, 1, -1, 0, 0, 0] } },
    );

    const content = await streams(await prepareSharedPdf(await save(doc)).then((p) => p.bytes));

    expect(content).toContain("1 0 0 1 90 80 cm");
    expect(content).toContain("1 0 0 1 340 100 cm");
  });

  it("removes scripts, automatic actions, attachments, links, notes and hidden fields", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const script = doc.context.obj({ S: "JavaScript", JS: PDFString.of("app.alert(1)") });
    doc.catalog.set(PDFName.of("OpenAction"), script);
    doc.catalog.set(
      PDFName.of("Names"),
      doc.context.obj({
        JavaScript: { Names: [PDFString.of("run"), script] },
        EmbeddedFiles: { Names: [] },
      }),
    );
    page.node.set(PDFName.of("AA"), doc.context.obj({ O: script }));
    annotate(doc, page, { Subtype: "Link", Rect: [10, 10, 60, 30], A: script });
    annotate(
      doc,
      page,
      { Subtype: "Text", Rect: [10, 40, 30, 60], Contents: PDFString.of("note") },
      { content: "0.5 g 0 0 150 40 re f" },
    );
    annotate(
      doc,
      page,
      { Subtype: "Widget", F: 2, Rect: [100, 100, 250, 140] },
      { content: "0.44 0.55 0.66 rg 0 0 150 40 re f" },
    );

    const prepared = await prepareSharedPdf(await save(doc));

    expectStatic(prepared.bytes);
    expect(prepared.bytes.toString("latin1")).not.toContain("app.alert");
    const content = await streams(prepared.bytes);
    expect(content).not.toMatch(/\/Flat[^\s]* Do/u);
    expect(content).not.toContain("0.44 0.55 0.66 rg");
  });

  it("refuses dynamic XFA forms and visible marks it cannot draw", async () => {
    const dynamic = await PDFDocument.create();
    dynamic.addPage();
    dynamic.catalog.set(PDFName.of("NeedsRendering"), dynamic.context.obj(true));
    await expect(prepareSharedPdf(await save(dynamic))).rejects.toMatchObject({
      code: "PDF_DYNAMIC_FORM",
    });

    const xfaOnly = await PDFDocument.create();
    xfaOnly.addPage();
    xfaOnly.catalog.set(
      PDFName.of("AcroForm"),
      xfaOnly.context.obj({
        Fields: [],
        XFA: xfaOnly.context.register(xfaOnly.context.stream("<xdp/>")),
      }),
    );
    await expect(prepareSharedPdf(await save(xfaOnly))).rejects.toMatchObject({
      code: "PDF_DYNAMIC_FORM",
    });

    const unknown = await PDFDocument.create();
    annotate(unknown, unknown.addPage(), {
      Subtype: "FreeText",
      Rect: [100, 100, 250, 140],
      Contents: PDFString.of("réponse"),
    });
    await expect(prepareSharedPdf(await save(unknown))).rejects.toMatchObject({
      code: "PDF_FLATTEN_FAILED",
    });
  });

  it("flattens the fields of a hybrid XFA form", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const form = doc.getForm();
    const field = form.createTextField("policy");
    field.setText("Police 123");
    field.addToPage(page, { x: 100, y: 700, width: 220, height: 24 });
    form.acroForm.dict.set(PDFName.of("XFA"), doc.context.register(doc.context.stream("<xdp/>")));

    const prepared = await prepareSharedPdf(await save(doc));

    expectStatic(prepared.bytes);
    expect(await streams(prepared.bytes)).toContain(hex("Police 123"));
  });
});
