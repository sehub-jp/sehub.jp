import { sysadminUrl, webauthnRpId } from "@sehub/auth/urls";

/**
 * パスキーを結びつけるサイト(Relying Party)。サーバー側の設定から決め、ブラウザから受け取った値は使わない。
 * パスキーは sehub.jp 全体で共通(rpId)だが、sysadmin からは sysadmin の origin だけを許可して渡す。
 * 本番では NEXT_PUBLIC_SYSADMIN_URL が、実際にアクセスする URL と同じである必要がある(違うと検証に失敗する)。
 */
export function relyingParty(): { rpId: string; rpOrigins: string[] } {
  return { rpId: webauthnRpId(sysadminUrl), rpOrigins: [new URL(sysadminUrl).origin] };
}
