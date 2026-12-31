import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase, sysadminCookieOptions } from "@sehub/auth/server";

/**
 * 1. トークンの更新: アクセストークンの期限が切れていれば、ここで更新して cookie を書き直す
 *    (Server Component からは cookie を書けないため)。
 * 2. ログインしていなければ /login へ送る(仮の確認)。本当の権限の確認は、各ページと Server Action が
 *    DB(is_platform_admin())に問い合わせて行う。ここは、ログイン画面へ早く送るためだけ。
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerSupabase(
    {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
    sysadminCookieOptions,
  );

  const { data } = await supabase.auth.getClaims();
  const { pathname, search } = request.nextUrl;

  if (!data?.claims && pathname !== "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // 静的ファイルなどは除く
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
