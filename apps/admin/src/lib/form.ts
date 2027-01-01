/** Server Action が画面に返す結果。成功で redirect するものは、失敗だけが返る。 */
export type FormState = {
  error?: string;
  message?: string;
  /** 失敗したとき、入力を残すための値(React は action のあとにフォームを空にする)。 */
  values?: Record<string, string>;
} | null;

export const FORBIDDEN = "この操作はできません。";
export const FAILED = "処理できませんでした。しばらくしてからもう一度お試しください。";
