import { Suspense } from "react";
import { requireOperator } from "@/lib/session";
import { SignOutForm } from "../sign-out-form";
import { Shell } from "./shell";

// 運営者(二段階認証まで通った人)だけが見る画面。
export default function ConsoleLayout({ children }: LayoutProps<"/">) {
  return (
    <Shell
      account={
        <Suspense fallback={null}>
          <Account />
        </Suspense>
      }
    >
      {children}
    </Shell>
  );
}

async function Account() {
  // 運営者として(二段階認証まで)ログインしていなければ、ここで該当の画面へ送られる。
  const operator = await requireOperator();
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="truncate px-2 text-muted-foreground" title={operator.email ?? undefined}>
        {operator.email}
      </p>
      {/* ボタンの文字を、上のメールの文字(px-2)と左端をそろえる。 */}
      <div className="px-2">
        <SignOutForm />
      </div>
    </div>
  );
}
