import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

async function lookupSeoRedirect(pathname) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;

  try {
    const endpoint = `${supabaseUrl}/rest/v1/redirects?select=target_path,status_code&source_path=eq.${encodeURIComponent(
      pathname
    )}&is_active=eq.true&limit=1`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    return updateSession(request);
  }

  // Only check dynamic SEO redirects for public content routes (skip static assets & sitemaps)
  if (
    !pathname.startsWith("/_next") &&
    !pathname.startsWith("/api") &&
    !/\.[a-z0-9]+$/i.test(pathname)
  ) {
    const rule = await lookupSeoRedirect(pathname);
    if (rule?.target_path) {
      const status = Number(rule.status_code) === 302 ? 302 : 301;
      const targetUrl = /^https?:\/\//i.test(rule.target_path)
        ? rule.target_path
        : new URL(rule.target_path, request.url);
      return NextResponse.redirect(targetUrl, status);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
