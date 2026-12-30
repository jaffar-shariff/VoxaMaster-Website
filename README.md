<p align="center">
  <img src="hero.png" width="100%" alt="VoxaMaster — browser-only voiceover enhancement demo" />
</p>

# VoxaMaster

**Generate anywhere. Sound better everywhere.**

**Live demo: [voxamaster.vercel.app](https://voxamaster.vercel.app/)** — try it in your browser, no install.

A browser-only voiceover enhancement demo: drop in an AI-generated narration, hear Original vs Enhanced side by side, and export the mastered WAV — all processed locally in your browser. No uploads, no account, no payment service.

## What it does

- Decodes visitor-selected audio locally (Web Audio) — files never leave the device
- Original / Enhanced A/B playback with waveform interaction
- WAV export of the enhanced result
- Included narration is a generated demo sample (`dawn.mp3`)
- Privacy page included; paid plans are proposals only — there is no checkout on this site

This repository contains the static marketing page and demo only — no extension source.

## Run locally

```bash
python -m http.server 8080
# visit http://localhost:8080
```

Opening the HTML directly can block loading the demo MP3.

## Deployment

Static site, no build step and no environment variables. On Vercel: framework **Other**, root directory `./`, no install/build command, serve the repository root.

Built by [Jaffar Shariff](https://github.com/jaffar-shariff) · Founder, YTGen.space
