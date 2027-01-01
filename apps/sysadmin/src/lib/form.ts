/** Server Action が画面に返す結果。ログインのように成功で redirect するものは、失敗だけが返る。 */
export type FormState = { error?: string; email?: string; message?: string } | null;
