/** Server Action が画面に返す結果。成功したときは redirect するので、ここに来るのは失敗だけ。 */
export type FormState = { error?: string; email?: string } | null;
