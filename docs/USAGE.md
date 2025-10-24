# DeepSeek-OCR Agent 使用ガイド

## 基本的な使い方

### 1. シンプルなOCR処理

Claude Codeで画像ファイルのパスを指定して、OCR処理を依頼します。

```
この画像をテキスト化して: ~/Documents/scan.png
```

Claude Codeが自動的にDeepSeek-OCR MCPツールを使用して処理します。

### 2. Markdown変換

文書画像をMarkdown形式に変換:

```
この文書をMarkdownに変換してください: receipt.jpg
```

### 3. 特定の情報抽出

カスタムプロンプトで特定の情報を抽出:

```
この領収書から以下の情報を抽出:
- 店舗名
- 日付
- 合計金額

画像: ~/Downloads/receipt_20250120.jpg
```

## Sub-Agentの活用

OCR専門タスクには `ocr-specialist` sub-agentを使用することで、より専門的な処理が可能です。

### Sub-Agentの呼び出し

```
@ocr-specialist この契約書をデジタル化して詳細を抽出
```

### Sub-Agentの利点

- OCR処理に特化したプロンプト
- エラーハンドリングの最適化
- 多言語対応のベストプラクティス適用
- 結果の自動整形

## MCPツールの詳細

### deepseek_ocr_extract

標準的なOCR処理用ツール。

#### パラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|-----|-----|------|
| image_path | string | ✓ | 画像ファイルのパス |
| prompt_type | enum | - | 処理タイプ（デフォルト: "markdown"） |
| search_text | string | - | 検索テキスト（prompt_type="find_text"時） |

#### prompt_type の種類

1. **markdown**: 文書をMarkdown形式に変換
   ```json
   {
     "image_path": "/path/to/doc.png",
     "prompt_type": "markdown"
   }
   ```

2. **plain_ocr**: プレーンテキスト抽出
   ```json
   {
     "image_path": "/path/to/image.png",
     "prompt_type": "plain_ocr"
   }
   ```

3. **describe**: 画像の内容を説明
   ```json
   {
     "image_path": "/path/to/photo.jpg",
     "prompt_type": "describe"
   }
   ```

4. **find_text**: 特定のテキストを検索
   ```json
   {
     "image_path": "/path/to/doc.png",
     "prompt_type": "find_text",
     "search_text": "Invoice Number"
   }
   ```

### deepseek_ocr_custom

カスタムプロンプトで高度なOCR処理。

#### パラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|-----|-----|------|
| image_path | string | ✓ | 画像ファイルのパス |
| custom_prompt | string | ✓ | カスタムプロンプト |

#### 使用例

**表データの抽出（CSV形式）**
```json
{
  "image_path": "/path/to/table.png",
  "custom_prompt": "Extract all table data and format as CSV"
}
```

**日本語のみ抽出**
```json
{
  "image_path": "/path/to/mixed.png",
  "custom_prompt": "日本語のテキストのみを抽出してください"
}
```

**メールアドレスと電話番号の抽出**
```json
{
  "image_path": "/path/to/contact.png",
  "custom_prompt": "Extract all email addresses and phone numbers, format as JSON"
}
```

## 実用例

### ユースケース1: 名刺のデジタル化

```
@ocr-specialist この名刺から情報を抽出して、以下の形式でまとめて:

{
  "name": "氏名",
  "company": "会社名",
  "title": "役職",
  "email": "メールアドレス",
  "phone": "電話番号",
  "address": "住所"
}

画像: ~/Desktop/business_card.jpg
```

### ユースケース2: 領収書の整理

```
この領収書から以下を抽出してスプレッドシート用に整形:
- 日付
- 店舗名
- カテゴリ（推測）
- 金額

画像: ~/Documents/receipts/*.jpg
```

### ユースケース3: 契約書のレビュー

```
@ocr-specialist この契約書をMarkdownに変換して、
重要な条項（支払条件、期間、解約条件）をハイライトして

画像: ~/Downloads/contract_draft.pdf
```

### ユースケース4: 手書きメモのデジタル化

```
この手書きメモをテキスト化して、
タスクリストとして整形してください

画像: ~/Pictures/meeting_notes.jpg
```

### ユースケース5: 多言語文書の処理

```
この英語と日本語が混在した文書を処理して、
それぞれの言語を分けて出力してください

画像: ~/Documents/bilingual_manual.png
```

## ベストプラクティス

### 画像の準備

1. **解像度**: 最低512x512、推奨1024x1024以上
2. **ファイル形式**: PNG、JPG、JPEG推奨
3. **明るさ**: 適切なコントラストを確保
4. **向き**: 文書が正しい向きになっているか確認

### 精度を上げるコツ

1. **明確なプロンプト**: 何を抽出したいか具体的に指定
2. **サンプル提供**: 期待する出力形式の例を示す
3. **段階的な処理**: 複雑な処理は段階に分ける

**悪い例**:
```
この画像から情報を抽出して
```

**良い例**:
```
この請求書から以下の項目を抽出してJSON形式で出力:
- 請求書番号
- 発行日
- 支払期限
- 請求金額（税込・税抜）
- 振込先情報
```

### コスト最適化

1. **バッチ処理**: 同じタイプの画像はまとめて処理
2. **適切なプロンプト**: 不要な処理を避ける
3. **画像サイズ**: 必要以上に大きい画像は避ける

## トラブルシューティング

### OCR結果が不正確

**原因と対処**:
- 画像の解像度が低い → より高解像度の画像を使用
- 文字が小さすぎる → 画像を拡大してから処理
- 手書き文字 → カスタムプロンプトで「手書き文字を含む」と明示

### 処理に時間がかかる

**原因と対処**:
- 初回実行のコールドスタート → 2回目以降は高速化
- 画像サイズが大きすぎる → 適切なサイズにリサイズ
- Modal Labsの混雑 → 時間帯を変えて再試行

### 特定の情報が抽出できない

**対処法**:
1. カスタムプロンプトで具体的に指示
2. 画像の該当部分をクローズアップ
3. OCR後にClaude Codeで後処理

## パフォーマンス目安

| 画像サイズ | 処理時間 | コスト（推定） |
|-----------|---------|---------------|
| 512x512   | 2-3秒   | $0.0005      |
| 1024x1024 | 3-4秒   | $0.0007      |
| 2048x2048 | 4-6秒   | $0.0010      |

※ 初回実行時はコールドスタート込みで+5-10秒

## よくある質問

**Q: PDFファイルは直接処理できますか？**
A: 現在は画像ファイル（PNG, JPG）のみ対応。PDFは事前に画像に変換してください。

**Q: バッチ処理で複数の画像を一度に処理できますか？**
A: 現在は1枚ずつの処理です。複数画像は順次実行してください。

**Q: 処理結果をファイルに保存できますか？**
A: Claude Codeに「結果をファイルに保存して」と依頼すれば自動で保存されます。

**Q: オフラインで使用できますか？**
A: いいえ。Modal Labs API経由のためインターネット接続が必要です。

## 次のステップ

- [README.md](README.md) - セットアップ方法と技術詳細
- [Modal Labs Documentation](https://modal.com/docs) - Modalの高度な使い方
- [DeepSeek-OCR GitHub](https://github.com/deepseek-ai/DeepSeek-OCR) - モデルの詳細
