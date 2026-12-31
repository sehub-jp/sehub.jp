import { SubmitButton } from "@sehub/ui/auth-form";
import { signOut } from "./actions";

export function SignOutForm({ label = "ログアウト" }: { label?: string }) {
  return (
    <form action={signOut}>
      <SubmitButton variant="plain">{label}</SubmitButton>
    </form>
  );
}
