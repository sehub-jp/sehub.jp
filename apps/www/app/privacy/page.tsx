import type { Metadata } from "next";
import { List, LegalPage, Section } from "@/components/legal";
import { site } from "@/components/site";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="プライバシーポリシー" updated="2026年12月7日">
      <p>
        Sehub(以下「当サービス」)は、主サイト(sehub.jp)、ドキュメントサイト(doc.sehub.jp)、
        ツールサイト(tool.sehub.jp)を運営しています。当サービスにおける利用者情報の取り扱いについて、以下のとおり定めます。
      </p>

      <Section title="1. 取得する情報">
        <List>
          <li>
            アカウント情報: メールアドレス、パスワード(ハッシュ化して保存され、当方が平文を知ることはありません)。
            Google または GitHub でログインした場合は、各社から提供される識別子、メールアドレス、表示名、プロフィール画像。
          </li>
          <li>
            アクセス情報: IP アドレス、ブラウザの種類、閲覧したページ、参照元などのアクセスログと、Cookie 等を通じた利用状況。
          </li>
          <li>
            お問い合わせ情報: GitHub の Issue などを通じてお寄せいただいた内容(公開されます)。
          </li>
        </List>
      </Section>

      <Section title="2. 利用目的">
        <List>
          <li>ログインなど、当サービスの機能を提供するため</li>
          <li>不正利用の防止、障害対応、セキュリティの確保のため</li>
          <li>利用状況を分析し、サービスを改善するため</li>
          <li>不具合やお問い合わせに対応するため</li>
        </List>
      </Section>

      <Section title="3. Cookie の利用">
        <p>
          ログイン状態を保持するため、sehub.jp とそのサブドメイン(doc / tool)で共有されるセッション Cookie を使用します。
          また、画面の配色設定(ライト / ダーク)をブラウザに保存します。これらはサービスの提供に必要なものです。
        </p>
      </Section>

      <Section title="4. アクセス解析">
        <p>
          当サービスは、利用状況の把握のため Google タグマネージャーおよび Google アナリティクスを利用することがあります。
          これらは Cookie を用いて匿名のトラフィックデータを収集します。収集されたデータは個人を特定するものではありません。
          Google 社による取り扱いは、
          <a href="https://policies.google.com/technologies/partner-sites?hl=ja" className="underline">
            Google のポリシー
          </a>
          をご確認ください。ブラウザの設定で Cookie を無効にすることで収集を拒否できます。
        </p>
      </Section>

      <Section title="5. 外部サービスへの委託・提供">
        <p>当サービスは、運営のため以下の外部サービスを利用しており、必要な範囲で情報が各社に送信・保存されます。</p>
        <List>
          <li>Supabase(認証およびデータベース)</li>
          <li>Vercel(ホスティングおよびアクセスログ)</li>
          <li>Google(ログイン、タグマネージャー、アナリティクス)</li>
          <li>GitHub(ログイン、Issue 管理)</li>
        </List>
        <p>
          上記のほか、法令に基づく場合を除き、本人の同意なく個人情報を第三者に提供することはありません。
          なお、これらのサービスのサーバーは日本国外にある場合があります。
        </p>
      </Section>

      <Section title="6. 安全管理">
        <p>
          取得した情報は、不正アクセス、紛失、改ざん、漏えいを防ぐため、通信の暗号化やアクセス制御など、合理的な安全管理措置を講じて取り扱います。
        </p>
      </Section>

      <Section title="7. 開示・訂正・削除">
        <p>
          ご本人から、保有する個人情報の開示、訂正、削除(アカウントの削除を含む)の請求があった場合は、本人確認のうえ、法令に従って合理的な期間内に対応します。下記のお問い合わせ先までご連絡ください。
        </p>
      </Section>

      <Section title="8. 未成年の方の利用">
        <p>未成年の方は、保護者の同意を得たうえで当サービスをご利用ください。</p>
      </Section>

      <Section title="9. 改定">
        <p>
          本ポリシーは、法令の変更やサービス内容の変更に応じて改定することがあります。重要な変更がある場合は、当サイト上でお知らせします。改定後は、このページに掲載した時点から効力を生じます。
        </p>
      </Section>

      <Section title="10. お問い合わせ">
        <p>
          本ポリシーに関するお問い合わせは、
          <a href={`${site.githubUrl}/issues`} className="underline">
            GitHub の Issues
          </a>
          までお願いします。
        </p>
      </Section>
    </LegalPage>
  );
}
