"use client";

import { useState, useTransition } from "react";
import { ActionButton, FormError } from "@sehub/ui/auth-form";
import { getPasskey, passkeySupported } from "@/lib/webauthn-browser";
import { beginPasskeyVerify, finishPasskeyVerify } from "./passkey-actions";

export function PasskeyVerify({ passkeys, next }: { passkeys: { id: string; name: string }[]; next: string }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function run(factorId: string) {
    setError(undefined);
    start(async () => {
      if (!passkeySupported()) return setError("このブラウザはパスキーに対応していません。");
      const begin = await beginPasskeyVerify(factorId);
      if (!begin.ok) return setError(begin.error);
      const credential = await getPasskey(begin.options as Parameters<typeof getPasskey>[0]);
      if (!credential) return setError("パスキーを確認できませんでした(キャンセルされた可能性があります)。");
      const done = await finishPasskeyVerify({ factorId, challengeId: begin.challengeId, credential, next });
      if (done && !done.ok) setError(done.error);
    });
  }

  return (
    <div className="flex max-w-sm flex-col gap-3">
      {passkeys.map((p) => (
        <ActionButton key={p.id} pending={pending} onClick={() => run(p.id)}>
          パスキーで確認する({p.name})
        </ActionButton>
      ))}
      <FormError>{error}</FormError>
    </div>
  );
}
