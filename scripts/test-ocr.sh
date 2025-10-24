#!/bin/bash

# DeepSeek-OCR テストスクリプト
# Usage: ./scripts/test-ocr.sh [画像パス]

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# カラー定義
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# 引数チェック
if [ $# -eq 0 ]; then
    echo -e "${YELLOW}使用方法: $0 <画像パス>${NC}"
    echo ""
    echo "例:"
    echo "  $0 ~/Downloads/document.png"
    exit 1
fi

IMAGE_PATH="$1"

# 画像ファイルの存在確認
if [ ! -f "${IMAGE_PATH}" ]; then
    echo -e "${RED}エラー: 画像ファイルが見つかりません: ${IMAGE_PATH}${NC}"
    exit 1
fi

echo "========================================="
echo "DeepSeek-OCR 動作テスト"
echo "========================================="
echo -e "画像: ${GREEN}${IMAGE_PATH}${NC}"
echo ""

# Modal経由でOCR実行
echo -e "${YELLOW}OCR処理を実行中...${NC}"
echo "（初回は5-10秒かかる場合があります）"
echo ""

cd "${PROJECT_ROOT}/modal_app"

modal run main.py --image-path "${IMAGE_PATH}"

echo ""
echo -e "${GREEN}テスト完了！${NC}"
