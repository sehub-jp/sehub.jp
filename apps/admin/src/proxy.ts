import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase, sharedCookieOptions } from "@sehub/auth/server";
import { adminUrl, loginUrl } from "@sehub/auth/urls";

/**
 * 1. トークンの更新: アクセストークンの期限が切れていれば、ここで更新して cookie を書き直す
 *    (Server Component からは cookie を書けないため)。
 * 2. ログインしていなければ、主サイトのログイン画面へ送る(戻り先は今のページ)。
 *    これは早く送るための仮の確認。データの権限は、DB(RLS)が判断する。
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
    sharedCookieOptions,
  );

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    const { pathname, search } = request.nextUrl;
    // 戻り先は、プロキシの内側のホスト名ではなく、公開している admin の URL で組み立てる。
    return NextResponse.redirect(loginUrl(new URL(pathname + search, adminUrl).toString()));
  }
  return response;
}

export const config = {
  // 静的ファイルなどは除く
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
