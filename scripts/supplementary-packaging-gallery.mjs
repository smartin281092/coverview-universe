import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createServer } from "node:http";

const directory = path.resolve("packages/ui/src/supplementary-products");
const manifest = JSON.parse(await readFile(path.join(directory, "manifest.json"), "utf8"));
const taxonomy = JSON.parse(
  await readFile("data/supplementary-insurance/2027/taxonomy.json", "utf8"),
);
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const categories = new Map(taxonomy.productCategories.map((c) => [c.key, c.label]));
const brands = [...new Set(manifest.products.map((p) => p.brand))].sort();
const options = (items) =>
  items
    .map(([value, label]) => `<option value="${escape(value)}">${escape(label)}</option>`)
    .join("");
const cards = manifest.products
  .map(
    (p) =>
      `<article data-brand="${escape(p.brand)}" data-category="${p.category}" data-search="${escape(`${p.brand} ${p.name} ${p.key}`.toLocaleLowerCase("fr"))}"><a href="${p.file}" target="_blank" rel="noopener"><img src="${p.file}" alt="Pack ${escape(p.brand)} ${escape(p.displayName)}" width="768" height="768" loading="lazy"></a><div class="copy"><small>${escape(p.brand)} · ${escape(categories.get(p.category))}</small><h2>${escape(p.displayName)}</h2>${p.displayName !== p.name ? `<p>${escape(p.name)}</p>` : ""}<code>${p.key}</code></div></article>`,
  )
  .join("\n");
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Packs des complémentaires santé — CoverView</title><style>*{box-sizing:border-box}body{margin:0;background:#f5f5f4;color:#171719;font:15px/1.5 Arial,sans-serif}header{padding:48px 5vw 28px;max-width:1600px;margin:auto}h1{font-size:clamp(30px,4vw,56px);line-height:1.07;letter-spacing:-.045em;margin:12px 0 16px;font-weight:500}.eyebrow{font-size:12px;letter-spacing:.1em}header p{max-width:760px;color:#5f6066}.filters{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}label{display:grid;gap:5px;font-size:12px;color:#5f6066}input,select{min-height:44px;border:1px solid #dadadc;border-radius:10px;background:white;padding:10px 12px;color:#171719;font:inherit}input{min-width:250px}input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #5558d9;outline-offset:3px}#count{margin:20px 0 0;color:#5f6066}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px;padding:0 5vw 50px;max-width:1600px;margin:auto}article{background:#fff;border:1px solid #e8e8e9;border-radius:18px;overflow:hidden}article[hidden]{display:none}a{display:block}img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain}.copy{padding:4px 20px 22px}small{font-size:11px;color:#717279}h2{font-size:20px;line-height:1.2;margin:10px 0;font-weight:500}.copy p{font-size:12px;color:#717279}code{font-size:10px;color:#84858b;overflow-wrap:anywhere}footer{padding:0 5vw 35px;max-width:1600px;margin:auto;font-size:12px;color:#717279}@media(max-width:600px){header{padding-top:28px}main{grid-template-columns:1fr 1fr;gap:10px}.copy{padding:6px 12px 16px}h2{font-size:16px}input,select{max-width:90vw}code{font-size:9px}}@media(max-width:360px){main{grid-template-columns:1fr}}</style><header><div class="eyebrow">COVERVIEW · CATALOGUE VISUEL 2027</div><h1>Les complémentaires.<br>Chaque produit, son pack.</h1><p>${manifest.total} visuels sur ${manifest.expected} produits du catalogue, avec les identités des assureurs et des accessoires adaptés aux prestations documentées. Illustrations conceptuelles ; les objets ne remplacent pas les conditions d’assurance.</p><div class="filters"><label>Rechercher<input id="query" type="search" placeholder="Produit, assureur ou clé…"></label><label>Assureur<select id="brand"><option value="">Tous les assureurs</option>${options(brands.map((b) => [b, b]))}</select></label><label>Catégorie<select id="category"><option value="">Toutes les catégories</option>${options([...categories])}</select></label></div><p id="count" aria-live="polite">${manifest.total} produits affichés</p></header><main>${cards}</main><footer>Génération : outil intégré imagegen. Sources et prompts : <a style="display:inline" href="prompts.json">prompts.json</a> · inventaire : <a style="display:inline" href="manifest.json">manifest.json</a>. Marques appartenant à leurs titulaires. Aucun prix ni promesse contractuelle ajouté aux packs.</footer><script>const cards=[...document.querySelectorAll('article')],q=document.querySelector('#query'),b=document.querySelector('#brand'),c=document.querySelector('#category');function filter(){let n=0;const query=q.value.trim().toLocaleLowerCase('fr');for(const a of cards){const show=(!b.value||a.dataset.brand===b.value)&&(!c.value||a.dataset.category===c.value)&&(!query||a.dataset.search.includes(query));a.hidden=!show;if(show)n++}document.querySelector('#count').textContent=n+(n===1?' produit affiché':' produits affichés')}for(const e of[q,b,c])e.addEventListener('input',filter);</script></html>`;
await writeFile(path.join(directory, "index.html"), html);
console.log(JSON.stringify({ gallery: path.join(directory, "index.html"), total: manifest.total }));
if (process.argv.includes("--serve")) {
  const types = {
    ".html": "text/html; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webp": "image/webp",
  };
  const allowed = new Set([
    "index.html",
    "manifest.json",
    "prompts.json",
    ...manifest.products.map((p) => p.file),
  ]);
  const server = createServer(async (request, response) => {
    const file = new URL(request.url, "http://127.0.0.1").pathname.slice(1) || "index.html";
    if (!allowed.has(file) || !["GET", "HEAD"].includes(request.method)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const bytes = await readFile(path.join(directory, file));
      response.writeHead(200, {
        "Content-Type": types[path.extname(file)],
        "Content-Length": bytes.length,
        "Cache-Control": "no-store",
      });
      response.end(request.method === "HEAD" ? undefined : bytes);
    } catch {
      response.writeHead(500).end();
    }
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.listen(4319, "127.0.0.1", () => console.log("Gallery: http://127.0.0.1:4319"));
}
