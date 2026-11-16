# Fine-tuning PublicEye's local model

`scripts/model_report.py` writes `train.jsonl` and `valid.jsonl` here. They come from
agenda excerpts and translations that local volunteers approved, rejected, or corrected.
These files hold only public agenda text and reviewed summaries. Plate-reader search
logs are never included.

The goal is a smaller model specialized for one job: spotting surveillance items
in Michigan and Florida agendas, and translating them in each chapter's own words.
It should run on an ordinary laptop.

> These steps are a starting recipe and have not been run on real PublicEye data yet.
> You need a few hundred reviewed examples before fine-tuning is worth it. Until
> then, the base model plus the glossary is the right setup.

## Mac (Apple silicon), with MLX

```bash
pip install mlx-lm
mlx_lm.lora --model Qwen/Qwen2.5-1.5B-Instruct --train --data training --iters 600 --batch-size 2
mlx_lm.fuse --model Qwen/Qwen2.5-1.5B-Instruct --adapter-path adapters --save-path publiceye-agenda
```

## NVIDIA GPU, with Unsloth

Follow Unsloth's chat-format LoRA notebook for `Qwen2.5-1.5B-Instruct` and point it
at `training/train.jsonl`.

## Run it in Ollama and compare it against the base model

Convert the fused model to GGUF with llama.cpp's `convert_hf_to_gguf.py`, then:

```bash
printf 'FROM ./publiceye-agenda.gguf\n' > Modelfile
ollama create publiceye-agenda -f Modelfile
python scripts/model_report.py --eval-model qwen2.5:3b-instruct      # base
python scripts/model_report.py --eval-model publiceye-agenda:latest  # fine-tuned
```

Only switch `llm.model` in a city file once the fine-tuned model scores higher on
volunteer-labeled examples it was **not** trained on (the `valid` split).
