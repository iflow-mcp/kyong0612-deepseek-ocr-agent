"""
DeepSeek-OCR Modal Functions
Modal Labs上でDeepSeek-OCRを実行するサーバーレス関数
"""
import modal
import os
import base64
from pathlib import Path
from typing import Optional, Dict, Any

# Modalアプリ定義
app = modal.App("deepseek-ocr")

# DeepSeek-OCR用のDockerイメージ定義
deepseek_image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("git", "wget", "curl")
    .pip_install(
        "torch==2.6.0",
        "torchvision",
        "torchaudio",
        "transformers==4.46.3",
        "tokenizers==0.20.3",
        "einops",
        "addict",
        "easydict",
        "Pillow",
        "accelerate",
    )
    # Flash Attentionのインストール（GPU利用時のみ）
    .run_commands(
        "pip install flash-attn==2.7.3 --no-build-isolation || echo 'Flash-attn installation failed, continuing...'"
    )
)

# 永続的なボリュームでモデルをキャッシュ
model_volume = modal.Volume.from_name(
    "deepseek-ocr-model-cache",
    create_if_missing=True
)

MODEL_CACHE_PATH = "/cache"


@app.function(
    image=deepseek_image,
    gpu="T4",  # NVIDIA T4 GPU（8GB VRAM）
    timeout=600,  # 10分タイムアウト
    volumes={MODEL_CACHE_PATH: model_volume},
    _allow_background_volume_commits=True,
)
def process_ocr(
    image_data: str,
    prompt: str = "<image>\n<|grounding|>Convert the document to markdown.",
    base_size: int = 1024,
    image_size: int = 640,
    crop_mode: bool = True,
) -> Dict[str, Any]:
    """
    画像からOCR処理を実行

    Args:
        image_data: Base64エンコードされた画像データ
        prompt: OCR処理用のプロンプト
        base_size: ベースサイズ（デフォルト: 1024）
        image_size: 画像サイズ（デフォルト: 640）
        crop_mode: クロップモードを有効化（デフォルト: True）

    Returns:
        OCR処理結果を含む辞書
    """
    import torch
    from transformers import AutoModel, AutoTokenizer
    from PIL import Image
    import io
    import time

    start_time = time.time()

    # モデルの読み込み
    model_name = "deepseek-ai/DeepSeek-OCR"
    cache_dir = Path(MODEL_CACHE_PATH) / "models"
    cache_dir.mkdir(parents=True, exist_ok=True)

    print(f"モデル読み込み開始: {model_name}")
    load_start = time.time()

    try:
        tokenizer = AutoTokenizer.from_pretrained(
            model_name,
            trust_remote_code=True,
            cache_dir=str(cache_dir)
        )

        model = AutoModel.from_pretrained(
            model_name,
            trust_remote_code=True,
            use_safetensors=True,
            cache_dir=str(cache_dir),
            device_map="auto",
            torch_dtype=torch.bfloat16,
        )

        model.eval()

        load_time = time.time() - load_start
        print(f"モデル読み込み完了: {load_time:.2f}秒")

        # Base64画像をデコード
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))

        # 一時ファイルに保存（DeepSeek-OCRはファイルパスを要求）
        temp_image_path = Path("/tmp/input_image.png")
        image.save(temp_image_path)

        # OCR処理実行
        print("OCR処理開始...")
        inference_start = time.time()

        result = model.infer(
            tokenizer,
            prompt=prompt,
            image_file=str(temp_image_path),
            output_path="/tmp",
            base_size=base_size,
            image_size=image_size,
            crop_mode=crop_mode,
            save_results=False,
            test_compress=False,
        )

        inference_time = time.time() - inference_start
        total_time = time.time() - start_time

        print(f"OCR処理完了: {inference_time:.2f}秒")
        print(f"合計処理時間: {total_time:.2f}秒")

        # 一時ファイル削除
        if temp_image_path.exists():
            temp_image_path.unlink()

        return {
            "success": True,
            "result": result,
            "metadata": {
                "model_load_time": load_time,
                "inference_time": inference_time,
                "total_time": total_time,
                "gpu": "T4",
                "model": model_name,
            }
        }

    except Exception as e:
        print(f"エラー発生: {str(e)}")
        import traceback
        traceback.print_exc()

        return {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc(),
        }


@app.function(
    image=deepseek_image,
    gpu="T4",
    timeout=600,
    volumes={MODEL_CACHE_PATH: model_volume},
)
def process_ocr_free_form(
    image_data: str,
    custom_prompt: str,
) -> Dict[str, Any]:
    """
    カスタムプロンプトでOCR処理を実行

    Args:
        image_data: Base64エンコードされた画像データ
        custom_prompt: カスタムプロンプト

    Returns:
        OCR処理結果
    """
    return process_ocr.local(
        image_data=image_data,
        prompt=f"<image>\n{custom_prompt}",
    )


@app.local_entrypoint()
def main(image_path: str = "test.png"):
    """
    ローカルテスト用エントリーポイント

    Usage:
        modal run main.py --image-path path/to/image.png
    """
    from PIL import Image
    import io

    # 画像を読み込んでBase64エンコード
    with open(image_path, "rb") as f:
        image_bytes = f.read()

    image_data = base64.b64encode(image_bytes).decode("utf-8")

    # OCR処理を実行
    print(f"画像を処理中: {image_path}")
    result = process_ocr.remote(image_data=image_data)

    if result["success"]:
        print("\n=== OCR結果 ===")
        print(result["result"])
        print("\n=== メタデータ ===")
        for key, value in result["metadata"].items():
            print(f"{key}: {value}")
    else:
        print(f"\nエラー: {result['error']}")


# FastAPI統合（オプション）
@app.function(
    image=deepseek_image.pip_install("fastapi[standard]"),
)
@modal.asgi_app()
def fastapi_app():
    """
    FastAPI経由でOCR APIを公開（オプション）

    Usage:
        modal serve main.py
    """
    from fastapi import FastAPI, UploadFile, File, Form
    from fastapi.responses import JSONResponse

    web_app = FastAPI(title="DeepSeek-OCR API")

    @web_app.post("/ocr")
    async def ocr_endpoint(
        file: UploadFile = File(...),
        prompt: str = Form("<image>\n<|grounding|>Convert the document to markdown."),
    ):
        """OCR処理エンドポイント"""
        try:
            # ファイルを読み込んでBase64エンコード
            contents = await file.read()
            image_data = base64.b64encode(contents).decode("utf-8")

            # OCR処理を実行（.spawn()で非同期実行）
            result = await process_ocr.spawn(
                image_data=image_data,
                prompt=prompt,
            )

            return JSONResponse(content=result)

        except Exception as e:
            return JSONResponse(
                status_code=500,
                content={"success": False, "error": str(e)}
            )

    @web_app.get("/health")
    async def health():
        """ヘルスチェックエンドポイント"""
        return {"status": "healthy", "service": "deepseek-ocr"}

    return web_app
