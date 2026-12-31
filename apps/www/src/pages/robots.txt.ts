import type { APIRoute } from "astro";
import { discovery } from "../content/discovery";

export const GET: APIRoute = () =>
  new Response(discovery.robots, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
