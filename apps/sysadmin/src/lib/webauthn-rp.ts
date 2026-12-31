import { sysadminUrl } from "@sehub/auth/urls";

/**
 * パスキーを結びつけるサイト(Relying Party)。サーバー側の設定から決め、ブラウザから受け取った値は使わない。
 * パスキーは、ここで決めたホスト(sysadmin)でしか使えない。www や admin、偽のサイトでは使えない。
 * 本番では NEXT_PUBLIC_SYSADMIN_URL が、実際にアクセスする URL と同じである必要がある(違うと検証に失敗する)。
 */
export function relyingParty(): { rpId: string; rpOrigins: string[] } {
  const url = new URL(sysadminUrl);
  return { rpId: url.hostname, rpOrigins: [url.origin] };
}
