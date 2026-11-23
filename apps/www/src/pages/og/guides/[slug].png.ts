import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { editorials, type Editorial } from "../../../content/editorial";
import { guideCopy } from "../../../content/fr/guides";

export const getStaticPaths: GetStaticPaths = () =>
  editorials
    .filter((entry) => entry.data.guide)
    .map((entry) => ({ params: { slug: entry.data.slug.split("/").at(-1) }, props: { entry } }));
const xml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export const GET: APIRoute = async ({ props }) => {
  const guide = (props.entry as Editorial).data.guide!;
  const lines = guideCopy.social[guide.pillar];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#fafafa"/><rect x="36" y="36" width="1128" height="558" rx="32" fill="white" stroke="#e5e5e5"/>
    <text x="86" y="115" fill="#0a0a0a" font-family="Arial,sans-serif" font-size="30">CoverView</text>
    <text x="86" y="203" fill="#525252" font-family="Arial,sans-serif" font-size="20">${xml(guide.category)} · ${xml(guide.jurisdiction)}</text>
    ${lines.map((line, i) => `<text x="82" y="${294 + 78 * i}" fill="#0a0a0a" font-family="Arial,sans-serif" font-size="64" letter-spacing="-2">${xml(line)}</text>`).join("")}
    <text x="80" y="510" fill="#0a0a0a" font-family="Arial,sans-serif" font-size="116" letter-spacing="-5">${guide.edition}</text>
    <circle cx="1000" cy="470" r="67" fill="#f5f5f5" stroke="#e5e5e5"/><text x="1000" y="485" text-anchor="middle" fill="#0a0a0a" font-family="Arial,sans-serif" font-size="46">${guide.pillar}</text>
  </svg>`;
  const image = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/png" } });
};
