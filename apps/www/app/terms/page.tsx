import type { Metadata } from "next";
import { List, LegalPage, Section } from "@/components/legal";
import { site } from "@/components/site";

export const metadata: Metadata = {
  title: "利用規約",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="利用規約" updated="2026年12月7日">
      <p>
        この利用規約(以下「本規約」)は、Sehub(以下「当サービス」)の利用条件を定めるものです。
        当サービスを利用された時点で、本規約に同意したものとみなします。
      </p>

      <Section title="第1条(適用範囲)">
        <p>
          本規約は、sehub.jp、doc.sehub.jp、tool.sehub.jp で提供するすべてのサイト、ドキュメント、ツール、およびアカウント機能に適用されます。
        </p>
      </Section>

      <Section title="第2条(アカウント)">
        <List>
          <li>アカウントの登録には、正確な情報を使用してください。</li>
          <li>メールアドレスとパスワード、または外部サービスのアカウントの管理は、利用者ご自身の責任で行ってください。</li>
          <li>アカウントを第三者に譲渡・貸与することはできません。</li>
        </List>
      </Section>

      <Section title="第3条(禁止事項)">
        <p>利用者は、以下の行為をしてはなりません。</p>
        <List>
          <li>法令または公序良俗に違反する行為</li>
          <li>当サービスや他の利用者の運営・利用を妨害する行為(過度な負荷をかける自動アクセスを含む)</li>
          <li>不正アクセス、脆弱性の悪用、認証の回避を試みる行為</li>
          <li>他者になりすます行為、または虚偽の情報を登録する行為</li>
          <li>第三者の権利(知的財産権、プライバシー等)を侵害する行為</li>
          <li>その他、当方が不適切と判断する行為</li>
        </List>
      </Section>

      <Section title="第4条(サービスの変更・中断・終了)">
        <p>
          当方は、事前の通知なく、当サービスの内容の変更、一時的な中断、または終了を行うことがあります。これにより利用者に生じた損害について、当方は責任を負いません。
        </p>
      </Section>

      <Section title="第5条(利用停止・アカウント削除)">
        <p>
          利用者が本規約に違反した場合、当方は事前の通知なく、当該利用者のアカウントの利用を停止または削除できるものとします。
        </p>
      </Section>

      <Section title="第6条(知的財産権)">
        <p>
          当サービスのソースコードは、
          <a href={site.githubUrl} className="underline">
            GitHub のリポジトリ
          </a>
          に記載されたライセンス(MIT License)に従って提供されます。それ以外の当サービスに関する権利は、当方または正当な権利者に帰属します。
        </p>
      </Section>

      <Section title="第7条(免責事項)">
        <List>
          <li>当サービスは現状有姿で提供され、特定の目的への適合性、正確性、継続性、安全性について、いかなる保証もしません。</li>
          <li>ツールの出力結果や、ドキュメントの内容を利用したことによる損害について、当方は責任を負いません。</li>
          <li>当サービスから外部サイトへリンクしている場合、そのサイトの内容について当方は責任を負いません。</li>
          <li>当方の故意または重大な過失による場合を除き、当方が負う損害賠償責任は、通常生じうる直接の損害に限られます。</li>
        </List>
      </Section>

      <Section title="第8条(個人情報の取り扱い)">
        <p>
          利用者の情報は、
          <a href="/privacy" className="underline">
            プライバシーポリシー
          </a>
          に従って取り扱います。
        </p>
      </Section>

      <Section title="第9条(規約の変更)">
        <p>
          当方は、必要に応じて本規約を変更できるものとします。変更後の規約は、このページに掲載した時点から効力を生じ、変更後に当サービスを利用した場合は、変更に同意したものとみなします。
        </p>
      </Section>

      <Section title="第10条(準拠法・管轄)">
        <p>
          本規約は日本法に準拠します。当サービスに関して紛争が生じた場合は、東京地方裁判所を第一審の専属的合意管轄裁判所とします。
        </p>
      </Section>

      <Section title="お問い合わせ">
        <p>
          本規約に関するお問い合わせは、
          <a href={`${site.githubUrl}/issues`} className="underline">
            GitHub の Issues
          </a>
          までお願いします。
        </p>
      </Section>
    </LegalPage>
  );
}
