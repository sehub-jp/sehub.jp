/** ブラウザ側(クライアント)専用。WebAuthn の API とサーバーの JSON の相互変換。 */

const toBuffer = (b64url: string): ArrayBuffer => {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64url.length / 4) * 4, "=");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
};

const toBase64Url = (buf: ArrayBuffer | null): string | undefined => {
  if (!buf) return undefined;
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

type CreateOptions = Omit<PublicKeyCredentialCreationOptions, "challenge" | "user" | "excludeCredentials"> & {
  challenge: string;
  user: Omit<PublicKeyCredentialUserEntity, "id"> & { id: string };
  excludeCredentials?: Desc[];
};
type GetOptions = Omit<PublicKeyCredentialRequestOptions, "challenge" | "allowCredentials"> & {
  challenge: string;
  allowCredentials?: Desc[];
};
type Desc = { id: string; type?: string; transports?: string[] };
const descriptors = (list: Desc[] | undefined): PublicKeyCredentialDescriptor[] | undefined =>
  list?.map((c) => ({ ...c, type: "public-key", id: toBuffer(c.id), transports: c.transports as AuthenticatorTransport[] | undefined }));

export const passkeySupported = () => typeof window !== "undefined" && "PublicKeyCredential" in window;

/** 登録(navigator.credentials.create)。キャンセルや失敗のときは null。 */
export async function createPasskey(options: CreateOptions): Promise<unknown | null> {
  try {
    const cred = (await navigator.credentials.create({
      publicKey: {
        ...options,
        challenge: toBuffer(options.challenge),
        user: { ...options.user, id: toBuffer(options.user.id) },
        excludeCredentials: descriptors(options.excludeCredentials),
      },
    })) as PublicKeyCredential | null;
    if (!cred) return null;
    const r = cred.response as AuthenticatorAttestationResponse;
    return {
      id: cred.id,
      rawId: cred.id,
      type: "public-key",
      response: {
        attestationObject: toBase64Url(r.attestationObject),
        clientDataJSON: toBase64Url(r.clientDataJSON),
        transports: r.getTransports?.(),
      },
      clientExtensionResults: cred.getClientExtensionResults(),
      authenticatorAttachment: cred.authenticatorAttachment ?? undefined,
    };
  } catch {
    return null;
  }
}

/** 確認(navigator.credentials.get)。キャンセルや失敗のときは null。 */
export async function getPasskey(options: GetOptions): Promise<unknown | null> {
  try {
    const cred = (await navigator.credentials.get({
      publicKey: {
        ...options,
        challenge: toBuffer(options.challenge),
        allowCredentials: descriptors(options.allowCredentials),
      },
    })) as PublicKeyCredential | null;
    if (!cred) return null;
    const r = cred.response as AuthenticatorAssertionResponse;
    return {
      id: cred.id,
      rawId: cred.id,
      type: "public-key",
      response: {
        authenticatorData: toBase64Url(r.authenticatorData),
        clientDataJSON: toBase64Url(r.clientDataJSON),
        signature: toBase64Url(r.signature),
        userHandle: toBase64Url(r.userHandle),
      },
      clientExtensionResults: cred.getClientExtensionResults(),
      authenticatorAttachment: cred.authenticatorAttachment ?? undefined,
    };
  } catch {
    return null;
  }
}
