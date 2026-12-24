# VoxaMaster website

Static marketing page and browser-only voiceover demo. Audio files selected by visitors are decoded locally. The included narration is a generated demo sample. This project contains no extension source or payment service.

## Local development

Run `python -m http.server 8080` in this directory and visit http://localhost:8080. Opening the HTML directly can block loading the demo MP3.

## Deployment

Import the repository on a hosting plan appropriate for commercial use. For Vercel, select Other, root directory ./, no install or build command, and serve the repository root. No environment variables required.

## Release checks

- Verify the sample plays, switch Original / Enhanced, try a local audio file, and export the WAV.
- Hover across the waveform or select a color below it. Check reduced-motion mode and phone layouts.
- Update the extension availability and privacy links in index.html when the store listing launches.
- Paid plans are proposals. There is no checkout or subscription billing on this site.
