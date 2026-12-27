<div align="center">

# Croquis（クロッキー）

**サイトマップを設計し、原稿を書き、本番サイト上でフィードバックを集める。直すのは AI エージェントに任せる。**

制作会社とプロダクトチームのための、オープンソースの Web サイトレビューツール。Cloudflare にワンクリックでセルフホストできます。

[English](README.md) · [使い方ガイド](docs/usage.ja.md) · [デプロイ](#ワンクリックでデプロイ)

![Croquis の受信箱：スクリーンショット・文言の修正案・閲覧環境つきのピン留めコメント](docs/images/v1/inbox.png)

</div>

## Croquis とは

Web 制作のフィードバックは、サイトマップはスプレッドシート、原稿はドキュメント、レビューはスクリーンショットツール…と散らばりがちです。Croquis はこの 3 つを同じ **ページ** に集約します。「`/pricing` に残っている指摘は？」の答えが一か所にあり、直す人・直す AI までつながります。

- **その場でフィードバック** — レビュアーはステージングや本番サイトの要素をクリックするだけ。再デプロイしても外れないピン（セレクタ・XPath・テキストの三重アンカー）、要素を囲んだスクリーンショット、画面サイズ、ブラウザ、コンソールエラー、失敗した通信を記録。「この文言をこう変えて」という修正案も添えられます。
- **クライアントはアカウント不要** — レビューリンクを送るだけ。サイトマップと原稿を見ながらコメントし、ページを承認できます（パスワード・有効期限も設定可）。
- **ちゃんとした受信箱** — 優先度・担当者・ラベル・ステータス（未対応〜確認待ち〜解決）、カンバンボード、`#番号` 検索。まだページがない URL へのコメントも専用の列で待機し、ページを作ると自動で紐づきます。
- **AI エージェント前提の設計** — MCP サーバーの 25 ツールで、Claude Code や Cursor がフィードバックを文脈ごと読み、コードを直し、コミットやプレビュー URL を報告できます。レビュアーの文章は常に「信頼できない入力」として渡します。
- **AI で時短** — 概要からサイトマップ下書き、ページ原稿の下書き、未解決フィードバックの要約、重複検出とタイトル付け、そして日本語・英語の誤字・表記ゆれチェック。
- **自分で運用できる** — Cloudflare Worker 1 つ、D1 データベース 1 つ、R2 バケット 1 つ。多くのチームは無料枠で動きます。サーバーは AGPL、ウィジェットと SDK は MIT。

## 画面

| | |
|---|---|
| ![クライアントのサイト上のウィジェット](docs/images/v1/widget-composer.png) | ![本番ページ上のピン](docs/images/v1/widget-pins.png) |
| **ウィジェット** — 要素をクリックして、指摘・文言の修正案・スクリーンショットを送信。 | **ピン** はサイトが変わっても要素についていきます。 |
| ![カンバンボード](docs/images/v1/board.png) | ![サイトマップと原稿・承認](docs/images/v1/sitemap.png) |
| **ボード** — ドラッグでステータスを進める。 | **サイトマップ** — ページ・原稿ブロック・クライアントの承認。 |
| ![共有ビューア](docs/images/v1/share-viewer.png) | ![ダークモード・日本語](docs/images/v1/inbox-dark-ja.png) |
| **共有ビューア** — クライアントが原稿を確認し、コメント・承認。 | **ダークモードと日本語** に全面対応。 |

## ワンクリックでデプロイ

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/humbulls/dev-croquis-tool)

1. ボタンを押すと、リポジトリがあなたの GitHub にコピーされ、D1 と R2 が自動で作られます。入力するのは 2 つのシークレットだけ：`AUTH_SECRET`（`openssl rand -hex 32` で生成）と `ADMIN_TOKEN`（インスタンスの管理用パスワード）。
2. デプロイされた URL を開き、`ADMIN_TOKEN` を入力してオーナーアカウントを作成。
3. プロジェクトを作り、ウィジェットのコードをサイトに貼り、レビューリンクを共有。

CLI で入れる場合は [セルフホストガイド](docs/self-hosting.md) を参照してください。

## ウィジェットの設置

```html
<script src="https://croquis.example.com/widget.js" data-croquis-key="ing_…" defer></script>
```

初期設定では、**共有とレビュー → その他 → サイト用リンクをコピー** で得たリンク（`?croquis=…`）からサイトを開いたレビュアーにだけ表示され、一般の訪問者には見えません。公開ベータなどで誰でも送れるようにしたい場合はプロジェクトを「常に表示」にします。詳しくは [ウィジェットガイド](docs/widget.md)。

## AI エージェントをつなぐ

**ワークスペース設定 → API キー** でキーを作り、Claude Code なら：

```bash
claude mcp add --transport http croquis https://croquis.example.com/mcp \
  --header "Authorization: Bearer crq_…"
```

「Northwind プロジェクトの未対応フィードバックを直して」と頼むと、組み込みプロンプト `fix-open-feedback` に沿って、各コメントのページ URL とセレクタから該当箇所を探し、コードを修正し、`croquis_report_fix` でコミットを報告します。コメントは「確認待ち」になり、クライアントが確認できます。詳しくは [MCP ガイド](docs/mcp.md)。

## ドキュメント

| | |
|---|---|
| [使い方ガイド（日本語）](docs/usage.ja.md) | チームとクライアントの使い方 |
| [Self-hosting](docs/self-hosting.md) | デプロイ・設定・アップグレード・バックアップ |
| [Widget](docs/widget.md) · [MCP](docs/mcp.md) · [API](docs/api.md) | 各機能のリファレンス（英語） |
| [Architecture](ARCHITECTURE.md) · [Data model](docs/data-model/README.md) · [ADR](docs/adr/README.md) | 設計ドキュメント |
| [Security](SECURITY.md) | 脅威モデルと脆弱性の報告 |

## ライセンス

サーバー（`packages/api`・`packages/dashboard`）は [AGPL-3.0-or-later](LICENSE)、ウィジェット・MCP・クライアント・共有パッケージ・デザイントークンは [MIT](packages/widget/LICENSE) です。クライアントのサイトへのウィジェット組み込みや MCP 設定の配布にコピーレフトの義務はかかりません。
