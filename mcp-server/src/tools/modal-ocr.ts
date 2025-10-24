/**
 * Modal Labs経由でDeepSeek-OCRを実行するツール
 */

import { readFileSync } from "fs";
import { spawn } from "child_process";
import path from "path";

interface OCRResult {
  success: boolean;
  result?: string;
  metadata?: {
    model_load_time: number;
    inference_time: number;
    total_time: number;
    gpu: string;
    model: string;
  };
  error?: string;
}

/**
 * プロンプトタイプからプロンプト文字列を生成
 */
function buildPrompt(
  promptType: string,
  searchText?: string
): string {
  switch (promptType) {
    case "markdown":
      return "<image>\n<|grounding|>Convert the document to markdown.";
    case "plain_ocr":
      return "<image>\nFree OCR.";
    case "describe":
      return "<image>\nDescribe the content of this image in detail.";
    case "find_text":
      if (!searchText) {
        throw new Error("search_text is required for find_text prompt type");
      }
      return `<image>\nFind and extract the following text: "${searchText}"`;
    default:
      return "<image>\n<|grounding|>Convert the document to markdown.";
  }
}

/**
 * Modal CLIを使用してOCR処理を実行
 */
async function runModalFunction(
  functionName: string,
  imagePath: string,
  prompt: string
): Promise<OCRResult> {
  return new Promise((resolve, reject) => {
    // 画像をBase64エンコード
    const imageBuffer = readFileSync(imagePath);
    const imageBase64 = imageBuffer.toString("base64");

    // Modal app のパスを取得
    const modalAppPath = path.resolve(
      process.cwd(),
      "../modal_app/main.py"
    );

    // Modal CLIでfunction呼び出し
    const modalProcess = spawn("modal", [
      "run",
      modalAppPath,
      `--function-name=${functionName}`,
      "--",
      imageBase64,
      prompt,
    ]);

    let stdout = "";
    let stderr = "";

    modalProcess.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    modalProcess.stderr.on("data", (data) => {
      stderr += data.toString();
      // Modal のログを表示
      console.error(`[Modal] ${data.toString().trim()}`);
    });

    modalProcess.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`Modal process exited with code ${code}\n${stderr}`));
        return;
      }

      try {
        // JSON結果をパース
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (error) {
        reject(new Error(`Failed to parse Modal output: ${error}\n${stdout}`));
      }
    });

    modalProcess.on("error", (error) => {
      reject(new Error(`Failed to spawn Modal process: ${error.message}`));
    });
  });
}

/**
 * DeepSeek-OCRでOCR処理を実行
 */
export async function processOCR(
  imagePath: string,
  promptType: string = "markdown",
  searchText?: string
): Promise<OCRResult> {
  try {
    const prompt = buildPrompt(promptType, searchText);

    console.error(`[Modal OCR] 画像: ${imagePath}`);
    console.error(`[Modal OCR] プロンプト: ${prompt}`);

    const result = await runModalFunction("process_ocr", imagePath, prompt);

    return result;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * カスタムプロンプトでOCR処理を実行
 */
export async function processOCRWithCustomPrompt(
  imagePath: string,
  customPrompt: string
): Promise<OCRResult> {
  try {
    const prompt = `<image>\n${customPrompt}`;

    console.error(`[Modal OCR] 画像: ${imagePath}`);
    console.error(`[Modal OCR] カスタムプロンプト: ${prompt}`);

    const result = await runModalFunction(
      "process_ocr_free_form",
      imagePath,
      prompt
    );

    return result;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: errorMessage,
    };
  }
}
