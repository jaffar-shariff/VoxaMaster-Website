<p align="center">
  <img src="hero.png" width="100%" alt="VoxaMaster — browser-only voiceover enhancement demo" />
</p>

# VoxaMaster

**Generate anywhere. Sound better everywhere.**

**Live demo: [voxamaster.vercel.app](https://voxamaster.vercel.app/)** — try it in your browser, no install.

A browser-only voiceover enhancement demo: drop in an AI-generated narration, hear Original vs Enhanced side by side, and export the mastered WAV — all processed locally in your browser. No uploads, no account, no checkout on the audio page.

## What it does

- Decodes visitor-selected audio locally (Web Audio) — files never leave the device
- Original / Enhanced A/B playback with waveform interaction
- WAV export of the enhanced result
- Included narration is a generated demo sample (`dawn.mp3`)
- Privacy page included; paid plans are proposals only — the separate sandbox cannot issue passes

This repository contains the static marketing page and demo only — no extension source.

## Run locally

```bash
python -m http.server 8080
# visit http://localhost:8080
```

Opening the HTML directly can block loading the demo MP3.

## Deployment

Static site plus a Node function under api/. No build step. On Vercel: framework **Other**, root directory `./`, no install/build command, serve the repository root.

## Paddle sandbox on Vercel Preview

The homepage stays free. Use the preview URL ending in /checkout/ (trailing slash), with a sandbox default payment link to that page. The static Python server only serves the demo. For local checkout use vercel dev. No live checkout, webhooks, subscription billing, storage or extension activation.

1. Create two sandbox one-time prices in USD. Use fixed quantity 1 and no trial. Set these Vercel Preview environment variables and redeploy:
   - PADDLE_SANDBOX_CLIENT_TOKEN — public test_ client token, never an API key
   - PADDLE_SANDBOX_MONTHLY_PRICE_ID — pri_ for $2.99, 30 days
   - PADDLE_SANDBOX_ANNUAL_PRICE_ID — pri_ for $19.99, 365 days
2. Optional server verification: set PADDLE_SANDBOX_API_KEY as a sensitive server-only Preview variable with transactions read permission. Never commit secrets. Without it, check completion in the sandbox dashboard. Select a pass, check the amount and one-time terms in Paddle, simulate success, decline and close. Test both prices.
3. Run node --test tests/paddle.test.cjs. A browser callback never grants access. Before live sales build durable fulfillment, handle refunds, connect extension activation, add support, terms, refunds and checkout privacy disclosures, and get Paddle domain approval. Keep test and live separate.

Built by [Jaffar Shariff](https://github.com/jaffar-shariff) · Founder, YTGen.space
