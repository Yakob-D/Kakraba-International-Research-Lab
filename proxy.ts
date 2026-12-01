import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
    const { pathname, searchParams } = request.nextUrl;

    // Safety net: if a login link ever lands on the home page
    // (Supabase falls back to the Site URL when the link's address
    // isn't on its approved list), forward it to the confirm route.
    if (pathname === "/") {
        if (searchParams.has("token_hash")) {
            const confirmUrl = request.nextUrl.clone();
            confirmUrl.pathname = "/portal/auth/confirm";
            return NextResponse.redirect(confirmUrl);
        }
        return NextResponse.next();
    }

    let response = NextResponse.next({ request });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet, headers) {
                    cookiesToSet.forEach(({ name, value}) => request.cookies.set(name, value));
                    response = NextResponse.next({ request });

                    cookiesToSet.forEach(({ name, value, options}) => response.cookies.set(name, value, options))

                    Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
                }
            }
        }
    )

    await supabase.auth.getClaims();

    return response;
}

export const config = {
    matcher: ["/", "/portal/:path*"],
}