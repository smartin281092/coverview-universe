import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, copyFile, readdir } from "node:fs/promises";
import path from "node:path";

// This script prepares prompts, persists built-in ImageGen output and validates assets.
// It never calls a generation API and never modifies the source insurance dataset.
const require = createRequire(path.resolve("apps/www/package.json"));
const sharp = require("sharp");
const local = path.resolve(".preview/supplementary-packaging");
const destination = path.resolve("packages/ui/src/supplementary-products");
const sourcePath = "data/supplementary-insurance/2027/products.json";
const catalogBytes = await readFile(sourcePath);
const catalog = JSON.parse(catalogBytes);
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const reference = path.resolve("packages/ui/src/health-products/hfm_2027_1542.webp");
const brands = {
  assura: ["Assura", "health-insurers/1542.png", "#e62d0a", "#e62d0a"],
  atupri: ["Atupri", "health-insurers/312.svg", "#324ab5", "#e72324"],
  axa: ["AXA", "companies/axa.svg", "#00008f", "#e4002b"],
  concordia: ["CONCORDIA", "health-insurers/290.svg", "#507387", "#ff8a00"],
  css: ["CSS", "health-insurers/8.svg", "#00a4e0", "#00a4e0"],
  "groupe-mutuel": ["Groupe Mutuel", "companies/groupe-mutuel.svg", "#003d4c", "#f2a900"],
  helsana: ["Helsana", "health-insurers/1562.svg", "#9a0941", "#9a0941"],
  kpt: ["KPT", "health-insurers/376.svg", "#d8321e", "#d8321e"],
  sanitas: ["Sanitas", "health-insurers/1509.png", "#00795d", "#63b32e"],
  swica: ["SWICA", "health-insurers/1384.svg", "#01bba8", "#01bba8"],
  sympany: ["Sympany", "health-insurers/509.svg", "#ed1b2f", "#ed1b2f"],
  visana: ["Visana", "health-insurers/1555.svg", "#e30613", "#000000"],
};
const shortTitles = {
  "atupri-adi": "ADI",
  "axa-intertours-voyages": "Intertours",
  "concordia-assurance-hospitalisation": "Assurance-hospitalisation",
  "concordia-indemnites-journalieres-standard-plus": "Indemnités journalières STANDARD et PLUS",
  "css-indemnites-journalieres-hospitalisation": "Indemnités journalières d’hospitalisation",
  "css-indemnites-journalieres-individuelle": "Indemnités journalières LCA",
  "css-protection-juridique": "Protection juridique privée et circulation",
  "groupe-mutuel-indemnite-journaliere-pi": "Indemnité journalière PI",
  "kpt-hospitalisation-flex": "Hôpital Flex Eco / Flex Top",
  "kpt-indemnites-journalieres-hospitalisation": "Indemnités journalières HT",
  "kpt-soins-dentaires": "Soins dentaires Z",
  "kpt-accidents-prestations-soins": "Prestations de soins accident U",
  "kpt-capital-accident": "Capital accident K",
  "kpt-capital-maladie-accident": "Capital maladie et accident KUTI",
  "kpt-protection-juridique-circulation-privee": "Protection juridique VPR",
  "visana-indemnites-journalieres-hospitalisation": "Indemnités journalières d’hospitalisation",
  "visana-capital-maladie-cdi": "Capital maladie CDI",
  "visana-assistance-urgence": "Assistance d’urgence",
  "visana-indemnites-journalieres-lca": "Indemnités journalières maladie LCA",
};
const special = {
  "css-cas-urgence":
    "a small realistic white ambulance scale model and a compact red rescue first-aid pouch; no travel luggage",
  "css-cure-soins":
    "a neatly rolled white treatment towel, two smooth spa stones and a small transparent glass water bowl",
  "css-frais-guerison-accident":
    "a compact folded elastic bandage, a miniature crutch and a blank medical folder",
  "css-frais-menage":
    "a small neutral wooden house, a blank desktop calendar and two tidy coin stacks",
  "groupe-mutuel-package-startersafe":
    "a small brushed-metal shield, a blank desktop calendar and two tidy coin stacks; no investment chart",
  "kpt-sicuranta":
    "a blank option-contract folder, an elegant small desktop calendar and a small neutral shield; NO hospital bed or current medical care, this is a future admission guarantee",
  "sanitas-hospital-upgrade":
    "a blank option-contract folder, an elegant small desktop calendar and a small neutral shield; NO hospital bed or current medical care, this is a future upgrade option",
  "kpt-accidents-prestations-soins":
    "a miniature crutch, a folded elastic bandage and a small neutral wooden house",
  "kpt-patient-prive": "a compact black-and-silver stethoscope and a neat blank medical folder",
  "visana-assistance-urgence":
    "a small wooden house, a small lidded meal container and a neat household-help folder; NO ambulance, this is assistance at home",
  "groupe-mutuel-acrobat":
    "a small child's bicycle helmet, a blank school exercise book and a small neutral protective shield; no infant accessories",
  "groupe-mutuel-kidsprotect":
    "a small soft beige teddy bear, a blank desktop calendar and two modest coin stacks; child income protection, no medical-treatment equipment or baby bottle",
  "kpt-teddy":
    "a small soft beige teddy bear, a blank desktop calendar and two modest coin stacks; child income protection, no medical-treatment equipment or baby bottle",
  "groupe-mutuel-package-kidsafe":
    "a small beige teddy bear, a neutral brushed-metal shield and a blank protection-contract folder",
  "sanitas-desir-d-enfant":
    "a small neutral ceramic heart and a neat blank medical folder with a subtle silver pen; fertility theme, NO baby, baby bottle or guaranteed-newborn imagery",
  "assura-nativa": "a pair of soft cream baby booties and a small neutral protective shield",
  "groupe-mutuel-provista-light":
    "a blank protection-contract folder, a neutral shield and two modest coin stacks; NO crutches or disability-treatment equipment",
  "groupe-mutuel-sekunda":
    "a small wooden house, a blank desktop calendar and two modest coin stacks; household income after accident, no maternity objects",
};
function accessories(p) {
  if (special[p.key]) return special[p.key];
  const has = (tag) => p.tags.includes(tag);
  switch (p.category) {
    case "alternative_medicine":
      return has("alt_medicine_remedies")
        ? "one small amber glass herbal-remedy bottle with blank label, a short neatly rolled white treatment towel and one delicate green medicinal herb sprig"
        : "a rolled white treatment towel, two smooth therapy stones and a simple small natural wooden massage tool; no remedy bottle";
    case "hospital":
      return "a refined small white hospital-bed scale model with one neatly made white pillow, a simple blank patient wristband and a folded white comfort blanket; NO money, luxury hotel imagery or room-class claims";
    case "dental":
      return has("orthodontics") && !has("dental_treatment")
        ? "a clean white dental arch demonstration model with a transparent orthodontic aligner and a small silver dental mirror; no medical gore"
        : "a clean white ceramic tooth demonstration model, a toothbrush and a small silver dental mirror; NO orthodontic braces or aligners";
    case "travel_abroad":
      return "a small elegant cream-and-blue globe, a neutral closed passport with NO legible personal data and a miniature silver airplane; NO cancelled ticket, baggage claim or cancellation promise";
    case "hospital_daily_cash":
      return "a small white hospital-bed scale model, two modest coin stacks and a blank desktop calendar; income-benefit theme, no figures";
    case "capital_accident":
      return "a folded elastic support bandage, a small neutral protective shield and two modest coin stacks; accident capital protection, NO investment chart";
    case "capital_illness":
      return "a blank medical-protection folder, a small neutral protective shield and two modest coin stacks; illness capital protection, NO investment chart";
    case "daily_allowance":
      return "a blank small desktop calendar, two modest coin stacks and a neat unbranded work notebook with pen; daily income protection, no medical-treatment promise";
    case "legal_protection":
      return "a small balanced brushed-metal scales-of-justice ornament, a neat blank legal folder and a silver pen; no judge gavel, no financial-return imagery";
    case "long_term_care":
      return "a small neutral wooden house, a neatly folded white care towel and two gently clasped wooden helping-hand figurines; respectful home-care theme, no people";
    case "prevention_wellbeing":
      return "a compact small dumbbell, a rolled white exercise towel and a natural green apple";
    case "family_maternity":
      return "a pair of cream baby booties, a neatly folded soft white baby blanket and a small neutral ceramic heart";
    case "combined":
      return "a compact black-and-silver stethoscope, a small white hospital-bed scale model and a simple blank medical folder";
    case "ambulatory_bundle": {
      const items = ["a compact black-and-silver stethoscope"];
      if (has("glasses_lenses")) items.push("a pair of stylish clear-lens eyeglasses");
      if (has("medication_non_listed"))
        items.push("one small pharmacy bottle with a blank white label");
      if (items.length < 3 && has("fitness_health_promotion"))
        items.push("a rolled white exercise towel");
      if (items.length < 3 && has("dental_treatment"))
        items.push("a small clean white ceramic tooth model");
      if (items.length < 3) items.push("a neat blank medical folder");
      return items.slice(0, 3).join(", ");
    }
    default:
      throw new Error(`Unmapped product category: ${p.key}`);
  }
}
function subtitleFor(p) {
  const specific = {
    "css-cas-urgence": "Transport et sauvetage",
    "css-frais-menage": "Protection du ménage",
    "css-frais-guerison-accident": "Protection accident",
    "kpt-accidents-prestations-soins": "Protection accident",
    "axa-accident-prive": "Protection accident",
    "groupe-mutuel-acrobat": "Protection accident enfant",
    "groupe-mutuel-kidsprotect": "Protection financière enfant",
    "kpt-teddy": "Protection financière enfant",
    "groupe-mutuel-package-kidsafe": "Prévoyance et protection",
    "groupe-mutuel-package-startersafe": "Prévoyance et protection",
    "groupe-mutuel-sekunda": "Protection du ménage",
    "atupri-indemnite-journaliere-menage": "Protection du ménage",
    "kpt-sicuranta": "Option de couverture future",
    "sanitas-hospital-upgrade": "Option de couverture future",
    "visana-assistance-urgence": "Assistance à domicile",
  };
  if (specific[p.key]) return specific[p.key];
  return (
    {
      capital_accident: "Protection accident",
      capital_illness: "Protection financière",
      daily_allowance: "Indemnités journalières",
      legal_protection: "Protection juridique",
      travel_abroad: "Assurance voyage",
      hospital_daily_cash: "Protection financière hospitalisation",
      combined: "Assurance complémentaire",
    }[p.category] ?? "Assurance maladie complémentaire"
  );
}
function promptFor(p, brand, title, objects) {
  return `Use case: product-mockup. Generate ONE square photorealistic conceptual insurance product pack, in EXACTLY the same family as the health insurance reference. Image 1 is STYLE/COMPOSITION reference only: upright slim rigid rectangular box, visible narrow left spine, same three-quarter camera angle, same large flowing tone-on-tone geometric facets, realistic satin paperboard, soft studio light, white seamless backdrop and floor, delicate contact shadow and generous white margins. Image 2 is the official ${brand[0]} logo; reproduce its ORIGINAL shapes accurately, with clear contrast (white version where necessary). Replace ALL Assura/reference branding unless the target itself is Assura. Box primary colour ${brand[2]}, restrained secondary brand accent ${brand[3]}, tonal highlights and deeper shadows. Front has the target logo near top, then the EXACT prominent product title ${JSON.stringify(title)}, then smaller exact text ${JSON.stringify(subtitleFor(p))}. Repeat title on spine when it fits. Elegant clean sans-serif typography, wrap long names into balanced readable lines without omission or spelling changes. NO other visible copy. REPLACE ALL original medical accessories with this small physically realistic still life at the LOWER RIGHT beside the box: ${objects}. Objects stay subordinate to the box, in natural colours, coherently lit and grounded on the same floor; maximum three objects, compact composition. No generic pills or stethoscope unless specifically requested above. No people, benefit badges, coverage amounts, prices, slogans, guarantees, offers, availability claims, invented services, year labels, watermark, extra company logos, large scene, collage or floating props. Entire product and all props UNCROPPED. The target brand is ${JSON.stringify(brand[0])}; the exact product title is ${JSON.stringify(title)}. Single high resolution square image.`;
}
await mkdir(destination, { recursive: true });
await mkdir(path.join(local, "logos"), { recursive: true });
await mkdir(path.join(local, "sources"), { recursive: true });
await mkdir(path.join(local, "records"), { recursive: true });
const [command, key, source] = process.argv.slice(2);
if (command === "prepare") {
  const logos = [];
  for (const [brandKey, brand] of Object.entries(brands)) {
    const input = path.resolve("apps/www/src/assets", brand[1]);
    const file = path.join(local, "logos", `${brandKey}.png`);
    await sharp(input, { density: 160 })
      .resize(640, 320, { fit: "contain", background: "#ffffff" })
      .png()
      .toFile(file);
    logos.push({
      input: file,
      top: Math.floor(logos.length / 3) * 190,
      left: (logos.length % 3) * 340,
    });
  }
  await sharp({ create: { width: 1020, height: 760, channels: 3, background: "#fff" } })
    .composite(
      await Promise.all(
        logos.map(async (l) => ({
          input: await sharp(l.input).resize(320, 160).toBuffer(),
          top: l.top,
          left: l.left,
        })),
      ),
    )
    .png()
    .toFile(path.join(local, "logos-contact.png"));
  const jobs = catalog.products.map((p) => {
    const brand = brands[p.insurer];
    if (!brand || !/^[a-z0-9-]+$/u.test(p.key)) throw new Error(`Invalid catalog product ${p.key}`);
    const displayName = shortTitles[p.key] ?? p.name;
    const objects = accessories(p);
    return {
      key: p.key,
      insurer: p.insurer,
      brand: brand[0],
      name: p.name,
      displayName,
      subtitle: subtitleFor(p),
      category: p.category,
      tags: p.tags,
      accessories: objects,
      logoSource: `apps/www/src/assets/${brand[1]}`,
      primaryColor: brand[2],
      secondaryColor: brand[3],
      prompt: promptFor(p, brand, displayName, objects),
      references: [reference, path.join(local, "logos", `${p.insurer}.png`)],
    };
  });
  await writeFile(path.join(local, "jobs.json"), JSON.stringify(jobs, null, 2) + "\n");
  await writeFile(
    path.join(destination, "prompts.json"),
    JSON.stringify(
      {
        method: "image_gen built-in",
        sourceCatalog: sourcePath,
        sourceCatalogSha256: sha(catalogBytes),
        products: jobs.map((job) => ({
          ...job,
          references: ["packages/ui/src/health-products/hfm_2027_1542.webp", job.logoSource],
        })),
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      total: jobs.length,
      jobs: path.join(local, "jobs.json"),
      logos: path.join(local, "logos-contact.png"),
    }),
  );
} else if (command === "record") {
  const jobs = JSON.parse(await readFile(path.join(local, "jobs.json")));
  const job = jobs.find((x) => x.key === key);
  if (!job || !source) throw new Error("Unknown product or missing generated source");
  const localSource = path.join(local, "sources", `${key}.png`);
  await copyFile(source, localSource);
  const bytes = await sharp(localSource)
    .resize(768, 768, { fit: "contain", background: "#fff" })
    .webp({ quality: 88 })
    .toBuffer();
  await writeFile(path.join(destination, `${key}.webp`), bytes);
  const metadata = await sharp(bytes).metadata();
  const record = {
    key,
    insurer: job.insurer,
    brand: job.brand,
    name: job.name,
    displayName: job.displayName,
    subtitle: job.subtitle,
    category: job.category,
    accessories: job.accessories,
    file: `${key}.webp`,
    width: metadata.width,
    height: metadata.height,
    bytes: bytes.length,
    sha256: sha(bytes),
    sourceImage: path.basename(source),
    method: "image_gen built-in",
    visualReview: "pending",
  };
  await writeFile(
    path.join(local, "records", `${key}.json`),
    JSON.stringify(record, null, 2) + "\n",
  );
  console.log(JSON.stringify({ key, bytes: bytes.length }));
} else if (command === "sheet") {
  const keys = key
    ? key.split(",")
    : (await readdir(path.join(local, "records")))
        .filter((x) => x.endsWith(".json"))
        .map((x) => x.slice(0, -5));
  const tileWidth = 280,
    tileHeight = 316,
    columns = Math.min(4, keys.length);
  const composites = [];
  for (const [i, item] of keys.entries()) {
    const input = await sharp(path.join(destination, `${item}.webp`))
      .resize(280, 280)
      .toBuffer();
    const x = (i % columns) * tileWidth,
      y = Math.floor(i / columns) * tileHeight;
    composites.push({ input, left: x, top: y });
    const label = `<svg width="280" height="36"><rect width="280" height="36" fill="white"/><text x="5" y="15" font-size="11" font-family="Arial">${item.replaceAll("&", "&amp;").slice(0, 42)}</text></svg>`;
    composites.push({ input: Buffer.from(label), left: x, top: y + 280 });
  }
  const file = source ?? path.join(local, "contact-sheet.jpg");
  await sharp({
    create: {
      width: columns * tileWidth,
      height: Math.ceil(keys.length / columns) * tileHeight,
      channels: 3,
      background: "#fff",
    },
  })
    .composite(composites)
    .jpeg({ quality: 90 })
    .toFile(file);
  await writeFile(
    file.replace(/\.jpg$/u, ".json"),
    JSON.stringify({ keys, status: "pending" }, null, 2) + "\n",
  );
  console.log(JSON.stringify({ file, total: keys.length }));
} else if (command === "manifest" || command === "validate") {
  const prompts = JSON.parse(await readFile(path.join(destination, "prompts.json")));
  const jobs = prompts.products;
  if (prompts.sourceCatalogSha256 !== sha(catalogBytes))
    throw new Error("Prompts refer to a different catalog");
  const saved =
    command === "validate"
      ? JSON.parse(await readFile(path.join(destination, "manifest.json")))
      : null;
  if (saved && saved.sourceCatalogSha256 !== sha(catalogBytes))
    throw new Error("Manifest refers to a different catalog");
  const records = saved?.products ?? [];
  for (const p of command === "manifest" ? catalog.products : []) {
    try {
      records.push(JSON.parse(await readFile(path.join(local, "records", `${p.key}.json`))));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  for (const r of records) {
    const product = catalog.products.find((p) => p.key === r.key);
    const job = jobs.find((p) => p.key === r.key);
    if (
      !product ||
      !job ||
      r.insurer !== product.insurer ||
      r.brand !== job.brand ||
      r.name !== product.name ||
      r.category !== product.category ||
      r.displayName !== job.displayName ||
      r.subtitle !== job.subtitle ||
      r.accessories !== job.accessories ||
      r.file !== `${r.key}.webp`
    )
      throw new Error(`Catalog mismatch ${r.key}`);
    if (r.visualReview !== "passed") throw new Error(`Visual review incomplete ${r.key}`);
    const bytes = await readFile(path.join(destination, r.file));
    const m = await sharp(bytes).metadata();
    if (
      m.width !== 768 ||
      m.height !== 768 ||
      r.width !== 768 ||
      r.height !== 768 ||
      bytes.length !== r.bytes ||
      sha(bytes) !== r.sha256
    )
      throw new Error(`Invalid asset ${r.key}`);
    await sharp(bytes).raw().toBuffer();
  }
  if (records.length !== catalog.products.length)
    throw new Error(`Incomplete catalog: ${records.length}/${catalog.products.length}`);
  const files = (await readdir(destination)).filter((file) => file.endsWith(".webp"));
  if (
    files.length !== records.length ||
    files.some((file) => !records.some((record) => record.file === file))
  )
    throw new Error("Unexpected WebP files");
  if (new Set(records.map((x) => x.sha256)).size !== records.length)
    throw new Error("Duplicate image content");
  const manifest = {
    version: 1,
    catalogYear: 2027,
    createdAt: "2026-11-19",
    sourceCatalog: sourcePath,
    sourceCatalogSha256: sha(catalogBytes),
    expected: catalog.products.length,
    total: records.length,
    missing: catalog.products
      .filter((p) => !records.some((r) => r.key === p.key))
      .map((p) => p.key),
    products: records,
  };
  if (command === "manifest")
    await writeFile(
      path.join(destination, "manifest.json"),
      JSON.stringify(manifest, null, 2) + "\n",
    );
  console.log(
    JSON.stringify({
      total: records.length,
      expected: manifest.expected,
      missing: manifest.missing.length,
      bytes: records.reduce((n, r) => n + r.bytes, 0),
    }),
  );
} else
  throw new Error(
    "Expected prepare | record <key> <png> | sheet [keys] [jpg] | manifest | validate",
  );
