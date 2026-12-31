"use client";

import { useState, useTransition } from "react";
import { ActionButton, FormError, TextField } from "@sehub/ui/auth-form";
import { createPasskey, passkeySupported } from "@/lib/webauthn-browser";
import { beginPasskeyEnroll, finishPasskeyEnroll } from "./passkey-actions";

export function PasskeyEnroll() {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function run(formData: FormData) {
    setError(undefined);
    start(async () => {
      if (!passkeySupported()) return setError("このブラウザはパスキーに対応していません。");
      const begin = await beginPasskeyEnroll(String(formData.get("name") ?? ""));
      if (!begin.ok) return setError(begin.error);
      const credential = await createPasskey(begin.options as Parameters<typeof createPasskey>[0]);
      if (!credential) return setError("パスキーを作成できませんでした(キャンセルされた可能性があります)。");
      // 成功すると、サーバー側でトップへ移動する。
      const done = await finishPasskeyEnroll({ factorId: begin.factorId, challengeId: begin.challengeId, credential });
      if (done && !done.ok) setError(done.error);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(new FormData(e.currentTarget));
      }}
      className="flex max-w-sm flex-col gap-4"
    >
      <TextField label="パスキーの名前" name="name" maxLength={40} description="どの端末か分かる名前をつけます。例: MacBook、YubiKey" required />
      <FormError>{error}</FormError>
      <ActionButton type="submit" pending={pending}>
        パスキーを登録する
      </ActionButton>
    </form>
  );
}
