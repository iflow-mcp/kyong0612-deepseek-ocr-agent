#!/bin/bash

# DeepSeek-OCR Agent セットアップスクリプト
# Usage: ./scripts/setup.sh

set -e

echo "========================================="
echo "DeepSeek-OCR Agent セットアップ開始"
echo "========================================="

# カラー定義
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 現在のディレクトリを保存
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo -e "${GREEN}プロジェクトルート: ${PROJECT_ROOT}${NC}"

# 1. Python環境確認
echo ""
echo "Step 1: Python環境の確認..."
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}エラー: Python3が見つかりません${NC}"
    echo "Homebrewでインストール: brew install python@3.12"
    exit 1
fi

PYTHON_VERSION=$(python3 --version | cut -d ' ' -f 2)
echo -e "${GREEN}Python ${PYTHON_VERSION} が見つかりました${NC}"

# 2. Node.js環境確認
echo ""
echo "Step 2: Node.js環境の確認..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}エラー: Node.jsが見つかりません${NC}"
    echo "インストール方法:"
    echo "  - Homebrew: brew install node"
    echo "  - nvm: nvm install --lts"
    exit 1
fi

NODE_VERSION=$(node --version)
echo -e "${GREEN}Node.js ${NODE_VERSION} が見つかりました${NC}"

# 3. Modal CLIインストール
echo ""
echo "Step 3: Modal CLIのインストール..."
if ! command -v modal &> /dev/null; then
    echo -e "${YELLOW}Modal CLIをインストール中...${NC}"
    pip3 install modal
else
    MODAL_VERSION=$(modal --version 2>&1 | head -n 1)
    echo -e "${GREEN}${MODAL_VERSION} が既にインストールされています${NC}"
fi

# 4. Modal認証確認
echo ""
echo "Step 4: Modal認証の確認..."
if ! modal token verify &> /dev/null; then
    echo -e "${YELLOW}Modal認証が必要です${NC}"
    echo "以下のコマンドでModal認証を行ってください:"
    echo "  modal token new"
    echo ""
    read -p "今すぐModal認証を行いますか? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        modal token new
    else
        echo -e "${YELLOW}後で 'modal token new' を実行してください${NC}"
    fi
else
    echo -e "${GREEN}Modal認証済み${NC}"
fi

# 5. Modal appのデプロイ
echo ""
echo "Step 5: Modal Appのデプロイ..."
cd "${PROJECT_ROOT}/modal_app"

echo -e "${YELLOW}Modal appをデプロイ中...${NC}"
echo "これには数分かかる場合があります（初回のみ）"

modal deploy main.py

echo -e "${GREEN}Modal appのデプロイが完了しました${NC}"

# 6. MCP Serverのビルド
echo ""
echo "Step 6: MCP Serverのビルド..."
cd "${PROJECT_ROOT}/mcp-server"

if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}依存関係をインストール中...${NC}"
    npm install
fi

echo -e "${YELLOW}TypeScriptをビルド中...${NC}"
npm run build

echo -e "${GREEN}MCP Serverのビルドが完了しました${NC}"

# 7. Claude Desktop設定
echo ""
echo "Step 7: Claude Desktop設定..."

CLAUDE_CONFIG_DIR="${HOME}/Library/Application Support/Claude"
CLAUDE_CONFIG_FILE="${CLAUDE_CONFIG_DIR}/claude_desktop_config.json"

echo "Claude Desktop設定ファイルのパス:"
echo "  ${CLAUDE_CONFIG_FILE}"

if [ ! -f "${CLAUDE_CONFIG_FILE}" ]; then
    echo -e "${YELLOW}Claude Desktop設定ファイルが見つかりません${NC}"
    echo "手動で設定ファイルを作成してください:"
    echo "  cp ${PROJECT_ROOT}/config/claude_desktop_config.json \"${CLAUDE_CONFIG_FILE}\""
else
    echo -e "${GREEN}Claude Desktop設定ファイルが存在します${NC}"
    echo ""
    echo "以下の設定をClaude Desktop設定に追加してください:"
    echo ""
    cat "${PROJECT_ROOT}/config/claude_desktop_config.json"
    echo ""
fi

# 8. 動作確認
echo ""
echo "========================================="
echo "セットアップ完了!"
echo "========================================="
echo ""
echo "次のステップ:"
echo ""
echo "1. Claude Desktopを再起動してください"
echo ""
echo "2. 動作テスト（オプション）:"
echo "   cd ${PROJECT_ROOT}/modal_app"
echo "   modal run main.py --image-path /path/to/test/image.png"
echo ""
echo "3. Claude Codeで以下のように使用できます:"
echo "   - 'この画像をOCRして' と依頼"
echo "   - '/ocr-specialist' sub-agentを呼び出し"
echo ""
echo -e "${GREEN}準備完了です！${NC}"
