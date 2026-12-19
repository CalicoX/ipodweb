import { NextRequest, NextResponse } from "next/server";

function browserLanguage(header: string | null) {
  const preferred = header?.toLowerCase().split(",").map(item => {
    const [tag, weight] = item.trim().split(/\s*;\s*q\s*=\s*/);
    return { tag: tag.split("-")[0], q: weight === undefined ? 1 : Number(weight) };
  }).filter(({ tag, q }) => tag && tag !== "*" && q > 0 && q <= 1)
    .sort((a, b) => b.q - a.q);
  // Prefer a supported language, even if the first choice isn't available.
  return preferred?.find(({ tag }) => tag === "zh" || tag === "en")?.tag
    ?? (preferred?.length ? "en" : "zh");
}

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const choice = url.searchParams.get("lang");
  const explicit = choice === (url.pathname === "/en" ? "en" : "zh");
  const saved = request.cookies.get("pod-language")?.value;
  const language = saved === "en" || saved === "zh" ? saved : browserLanguage(request.headers.get("accept-language"));
  const redirect = !explicit && url.pathname === "/" && language === "en";
  if (redirect) url.pathname = "/en";
  const response = redirect ? NextResponse.redirect(url) : NextResponse.next();
  if (explicit) {
    response.cookies.set("pod-language", choice, {
      path: "/", maxAge: 31536000, sameSite: "lax", httpOnly: true,
    });
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

export const config = { matcher: ["/", "/en"] };
