# Cloud Deployment Guide (Modal + Vercel)

Host the full **Beyond the Canopy** app in the cloud without running anything on your laptop:
- **Modal** (`$30/mo` free Starter credits) hosts the FastAPI backend + `nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16` + your `best-checkpoint/` LoRA adapter on an **A100 80GB** GPU (`min_containers=0`, scales to `$0` when idle).
- **Vercel** (free Hobby tier) hosts the React frontend (`frontend/`).

---

## 1. Deploy Backend + 30B LoRA Model on Modal

```bash
# Install Modal CLI and log in (opens browser)
pip install modal
modal setup

# Create the persistent volume and upload your trained LoRA checkpoint (~692 MB)
modal volume create canopyiq-adapter
modal volume put canopyiq-adapter best-checkpoint /best-checkpoint

# Deploy the serverless GPU API
modal deploy modal_app.py
```

Modal prints a live HTTPS URL like:
```text
https://<your-workspace>--canopyiq-api-fastapi-app.modal.run
```

*(Tip: set a spending limit/alert in your Modal dashboard billing settings so you stay within the `$30/mo` free credits. The first request after idle takes ~1 min to load the 30B weights; subsequent requests are fast while warm for 2 minutes.)*

Quick test once deployed:
```bash
curl https://<your-workspace>--canopyiq-api-fastapi-app.modal.run/health
```

> **Optional note on custom `adapter_config.json` key:** `best-checkpoint/adapter_config.json` includes `"moe_hybrid_shared_lora": true` from Adaption's Together-based MoE LoRA trainer. If standard `peft` reports an unexpected keyword argument on first boot, check the Modal logs (`modal app logs canopyiq-api`) — we can adjust `LocalLoraProvider` to load the state dict with `peft` cleanly if needed.

---

## 2. Deploy Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import **`Tharungurusamy/Beyond-the-Canopy`**.
2. Set **Root Directory** to `frontend`.
3. Add **Environment Variables**:
   - `VITE_USE_MOCK` = `false`
   - `VITE_API_URL` = `https://<your-workspace>--canopyiq-api-fastapi-app.modal.run` *(no trailing slash)*
4. Click **Deploy**.

`frontend/vercel.json` is already configured so SPA routes (`/analyze`, `/observations`, `/clusters`, `/performance`, etc.) work on page refresh, and `modal_app.py` already allows `https://*.vercel.app` via `CORS_ORIGIN_REGEX`.
