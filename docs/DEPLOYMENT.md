# デプロイメントガイド

## Modal Labs へのデプロイ

### 初回デプロイ

```bash
cd modal_app
modal deploy main.py
```

デプロイが成功すると、以下のような出力が表示されます:

```
✓ Created objects.
├── 🔨 Created mount /Users/username/deepseek-ocr-agent/modal_app
├── 🔨 Created deepseek_image => im-xxxxxxxxxxxxx
├── 🔨 Created model_volume => vo-xxxxxxxxxxxxx
└── 🔨 Created function process_ocr => fu-xxxxxxxxxxxxx

✓ App deployed! 🎉

View Deployment: https://modal.com/apps/ap-xxxxxxxxxxxxx
```

### デプロイの更新

コードを変更した後、再度デプロイ:

```bash
modal deploy main.py
```

### デプロイの確認

```bash
# デプロイ済みアプリ一覧
modal app list

# 特定アプリの詳細
modal app show deepseek-ocr
```

## MCPサーバーのデプロイ

### ビルド

```bash
cd mcp-server
npm run build
```

### 本番環境用ビルド

```bash
npm run build
# distディレクトリが生成される
```

### Claude Desktop設定の更新

`~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "deepseek-ocr": {
      "command": "node",
      "args": [
        "/Users/username/deepseek-ocr-agent/mcp-server/dist/index.js"
      ]
    }
  }
}
```

## 環境別設定

### 開発環境

```bash
# Modal: 開発モード
modal serve modal_app/main.py

# MCP Server: 開発モード
cd mcp-server
npm run dev
```

### 本番環境

```bash
# Modal: 本番デプロイ
modal deploy modal_app/main.py

# MCP Server: ビルド
cd mcp-server
npm run build
```

## モニタリング

### Modal Labsダッシュボード

1. https://modal.com/ にアクセス
2. アプリケーション一覧から `deepseek-ocr` を選択
3. 実行ログ、メトリクス、コストを確認

### ローカルログ

MCPサーバーのログは標準エラー出力に出力されます:

```bash
# Claude Desktop のログを確認（macOS）
tail -f ~/Library/Logs/Claude/mcp*.log
```

## コスト管理

### Modal Labsの使用量確認

1. Modal Labsダッシュボード
2. "Usage" タブ
3. GPU使用時間とコストを確認

### 月次コスト試算

```python
# 使用量からコスト計算
gpu_seconds = 9000  # 月間GPU使用秒数
cost_per_second = 0.000164  # T4 GPU
monthly_cost = gpu_seconds * cost_per_second
print(f"月額コスト: ${monthly_cost:.2f}")
```

### アラート設定

Modal Labsダッシュボードでコストアラートを設定:

1. Settings → Billing
2. "Set budget alert" で上限を設定（例: $25/月）

## バックアップ

### コードのバックアップ

```bash
# Gitリポジトリとして管理
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### Modalボリュームのバックアップ

```bash
# モデルキャッシュのバックアップ（必要に応じて）
modal volume get deepseek-ocr-model-cache /local/backup/path
```

## スケーリング

### GPU種類の変更

より高性能なGPUに変更（`modal_app/main.py`）:

```python
@app.function(
    gpu="A10G",  # T4 → A10G（より高速）
    # または "A100" （最高性能）
)
```

**料金比較**:
- T4: $0.000164/秒
- A10G: $0.000306/秒
- A100 40GB: $0.000583/秒
- A100 80GB: $0.000694/秒

### 同時実行数の調整

```python
@app.function(
    gpu="T4",
    concurrency_limit=5,  # 同時実行数の上限
)
```

## セキュリティ

### 環境変数の管理

機密情報は環境変数で管理:

```bash
# Modal Secretsを使用
modal secret create my-secret KEY=value
```

```python
# main.pyで使用
@app.function(
    secrets=[modal.Secret.from_name("my-secret")]
)
```

### アクセス制御

Modal appへのアクセスを制限:

```python
@app.function(
    allow_concurrent_inputs=10,  # 同時リクエスト数制限
)
```

## CI/CD

### GitHub Actionsの例

`.github/workflows/deploy.yml`:

```yaml
name: Deploy to Modal

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: "3.12"

      - name: Install Modal
        run: pip install modal

      - name: Deploy to Modal
        env:
          MODAL_TOKEN_ID: ${{ secrets.MODAL_TOKEN_ID }}
          MODAL_TOKEN_SECRET: ${{ secrets.MODAL_TOKEN_SECRET }}
        run: |
          modal token set --token-id $MODAL_TOKEN_ID --token-secret $MODAL_TOKEN_SECRET
          cd modal_app
          modal deploy main.py
```

## トラブルシューティング

### デプロイエラー

**エラー**: `ModuleNotFoundError: No module named 'flash_attn'`

**対処**: Flash Attentionのインストールは任意です。警告は無視して問題ありません。

**エラー**: `modal.exception.AuthError`

**対処**:
```bash
modal token new
```

### 実行エラー

**エラー**: `GPU out of memory`

**対処**: より大きいVRAMのGPUに変更（T4 8GB → A10G 24GB）

## ロールバック

### 以前のバージョンに戻す

```bash
# Modalのデプロイ履歴を確認
modal app list --history

# 特定バージョンをデプロイ
modal app deploy <app-id>
```

## パフォーマンスチューニング

### コールドスタート最適化

```python
@app.function(
    gpu="T4",
    keep_warm=1,  # 常に1インスタンスをウォーム状態に保つ（有料）
)
```

### イメージキャッシング

```python
deepseek_image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install(...)
    # イメージはModal側でキャッシュされる
)
```

## 本番環境チェックリスト

- [ ] Modal app が正常にデプロイされている
- [ ] MCPサーバーがビルドされている
- [ ] Claude Desktop設定が正しい
- [ ] Modal認証が有効
- [ ] コストアラートが設定されている
- [ ] ログ監視が設定されている
- [ ] バックアップ戦略が決まっている
- [ ] エラーハンドリングが適切
- [ ] ドキュメントが最新
- [ ] テストが通過している
