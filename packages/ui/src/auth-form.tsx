"use client";

// ログイン・二段階認証の画面で使うフォーム部品。見た目は ui-sdk のテーマに任せ、ここでは並べ方だけ決める。
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { OTPInput, OTPInputGroup, OTPInputSlot } from "@ui-sdk/react/otp-input";
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@ui-sdk/react/password-input";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** フォーム全体の枠。縦に並べる。 */
/**
 * `action`: Server Action など。完了するとフォームの入力が消える(React の仕様)。
 * `onSubmit`: ブラウザ側で処理するとき。失敗しても入力が残る。
 */
export function AuthForm({
  action,
  onSubmit,
  children,
}: {
  action?: (formData: FormData) => void;
  onSubmit?: (formData: FormData) => void;
  children: ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={
        onSubmit
          ? (e) => {
              e.preventDefault();
              onSubmit(new FormData(e.currentTarget));
            }
          : undefined
      }
      className="flex w-full max-w-sm flex-col gap-4"
    >
      {children}
    </form>
  );
}

export function TextField({
  label,
  name,
  type = "text",
  autoComplete,
  required,
  defaultValue,
  description,
  maxLength,
}: {
  label: string;
  name: string;
  type?: "text" | "email";
  autoComplete?: string;
  required?: boolean;
  defaultValue?: string;
  description?: string;
  maxLength?: number;
}) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <Input type={type} autoComplete={autoComplete} required={required} defaultValue={defaultValue} maxLength={maxLength} />
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function PasswordField({
  label,
  name,
  autoComplete,
  required,
  maxLength = 1000,
}: {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <PasswordInput required={required} autoComplete={autoComplete}>
        <PasswordInputControl maxLength={maxLength} />
        <PasswordInputToggle aria-label="パスワードを表示">
          {(state) => (state.visible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />)}
        </PasswordInputToggle>
      </PasswordInput>
    </Field>
  );
}

/** 認証アプリの 6 桁のコード。 */
export function OtpField({ label, name, description }: { label: string; name: string; description?: string }) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <OTPInput maxLength={6} required>
        <OTPInputGroup>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <OTPInputSlot key={index} index={index} />
          ))}
        </OTPInputGroup>
      </OTPInput>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

/** フォームの送信中は押せない(二重送信を避ける)。 */
export function SubmitButton({ children, variant = "solid" }: { children: ReactNode; variant?: "solid" | "plain" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" data-variant={variant === "solid" ? "solid" : undefined} disabled={pending}>
      {pending ? "処理中…" : children}
    </Button>
  );
}

/** フォームの外から押すボタン(パスキーのように、ブラウザの処理を挟むもの)。 */
export function ActionButton({
  children,
  onClick,
  pending,
  type = "button",
  variant = "solid",
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  pending?: boolean;
  variant?: "solid" | "plain";
}) {
  return (
    <Button type={type} data-variant={variant === "solid" ? "solid" : undefined} disabled={pending} onClick={onClick}>
      {pending ? "処理中…" : children}
    </Button>
  );
}

/** フォームの上に出す失敗の知らせ。 */
export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-(--ui-destructive)">
      {children}
    </p>
  );
}
