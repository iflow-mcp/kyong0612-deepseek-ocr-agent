#!/usr/bin/env node
/**
 * DeepSeek-OCR MCP Server
 * Modal Labs経由でDeepSeek-OCRを実行するMCPサーバー
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { processOCR, processOCRWithCustomPrompt } from "./tools/modal-ocr.js";
import { z } from "zod";

// ツール定義
const tools: Tool[] = [
  {
    name: "deepseek_ocr_extract",
    description:
      "DeepSeek-OCRを使用して画像からテキストを抽出します。Markdown形式で出力されます。Modal Labs経由で実行されます。",
    inputSchema: {
      type: "object",
      properties: {
        image_path: {
          type: "string",
          description: "OCR処理する画像ファイルのパス",
        },
        prompt_type: {
          type: "string",
          enum: ["markdown", "plain_ocr", "describe", "find_text"],
          description:
            "処理タイプ: markdown=Markdown変換, plain_ocr=プレーンOCR, describe=画像説明, find_text=特定テキスト検索",
          default: "markdown",
        },
        search_text: {
          type: "string",
          description:
            "prompt_type='find_text'の場合、検索するテキスト（オプション）",
        },
      },
      required: ["image_path"],
    },
  },
  {
    name: "deepseek_ocr_custom",
    description:
      "カスタムプロンプトでDeepSeek-OCRを実行します。高度なOCR処理や特殊な要求に対応できます。",
    inputSchema: {
      type: "object",
      properties: {
        image_path: {
          type: "string",
          description: "OCR処理する画像ファイルのパス",
        },
        custom_prompt: {
          type: "string",
          description:
            "カスタムプロンプト（例: 'Extract only the table data', '日本語のみ抽出'）",
        },
      },
      required: ["image_path", "custom_prompt"],
    },
  },
];

// MCPサーバー初期化
const server = new Server(
  {
    name: "deepseek-ocr-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// ツールリストハンドラ
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// ツール実行ハンドラ
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "deepseek_ocr_extract") {
      const { image_path, prompt_type = "markdown", search_text } = args as {
        image_path: string;
        prompt_type?: string;
        search_text?: string;
      };

      console.error(`[MCP] OCR処理開始: ${image_path}`);
      console.error(`[MCP] プロンプトタイプ: ${prompt_type}`);

      const result = await processOCR(image_path, prompt_type, search_text);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } else if (name === "deepseek_ocr_custom") {
      const { image_path, custom_prompt } = args as {
        image_path: string;
        custom_prompt: string;
      };

      console.error(`[MCP] カスタムOCR処理開始: ${image_path}`);
      console.error(`[MCP] カスタムプロンプト: ${custom_prompt}`);

      const result = await processOCRWithCustomPrompt(
        image_path,
        custom_prompt
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } else {
      throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    console.error(`[MCP] エラー: ${errorMessage}`);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              success: false,
              error: errorMessage,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// サーバー起動
async function main() {
  console.error("[MCP] DeepSeek-OCR MCPサーバー起動中...");

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error("[MCP] サーバー起動完了");
  console.error("[MCP] Modal Labs経由でDeepSeek-OCRを実行します");
}

main().catch((error) => {
  console.error("[MCP] Fatal error:", error);
  process.exit(1);
});
