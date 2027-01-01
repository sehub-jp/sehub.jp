-- audit_log.actor の外部キーをやめる。
--
-- actor は `references auth.users on delete set null` だったが、audit_log は更新・削除ができない(追記のみ)ため、
-- 操作の記録を残した運営者のアカウントを削除しようとすると、actor を null にする更新が拒否されて、
-- ユーザーを削除できなくなる。
-- 記録は消さずに残すので、actor はただの uuid として持つ(アカウントが消えても、誰の操作だったか分かる)。
alter table public.audit_log drop constraint audit_log_actor_fkey;
