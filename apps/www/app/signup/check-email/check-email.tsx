"use client";

import { useSearchParams } from "next/navigation";

export function CheckEmail() {
  const email = useSearchParams().get("email");

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">確認メールを送信しました</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {email ? (
          <>
            <span className="font-medium text-foreground">{email}</span> 宛てにメールを送りました。
          </>
        ) : (
          "ご登録のメールアドレス宛てにメールを送りました。"
        )}
        メール内のリンクを開くと、登録が完了します。
      </p>
      <ul className="mt-6 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>メールが届かないときは、迷惑メールフォルダも確認してください。</li>
        <li>数分待っても届かない場合は、メールアドレスを確認して、もう一度登録してください。</li>
      </ul>
      <a href="/login" className="mt-8 text-sm underline underline-offset-4">
        ログインページへ戻る
      </a>
    </>
  );
}
