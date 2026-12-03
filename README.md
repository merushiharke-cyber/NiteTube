# NiteTube Media Fix Lab

Next.js browser-first media utility starter. This revision adds a responsive tool directory, batch image compression/conversion with ZIP export, image resizing and canvas-based metadata-clean exports, video metadata inspection, thumbnail extraction, subtitle timing repair and SRT/VTT conversion, plus guides, SEO metadata, sitemap and robots routes.

## Run locally

```bash
npm install
npm run dev
```

The dev and build scripts explicitly use Webpack (`next dev --webpack`, `next build --webpack`) to avoid the Turbopack `@ffmpeg/ffmpeg` worker URL resolution failure from the earlier starter. This revision deliberately removes the static `@ffmpeg/ffmpeg` import rather than reproducing that bundler issue.

## Important feature status

- **Implemented in this starter:** batch image compression, image conversion, resizing, social image custom dimensions, canvas clean-copy export, video metadata inspection, thumbnail extraction, target-bitrate video re-recording to WebM with MediaRecorder, audio-to-WAV conversion, basic audio peak normalization and leading/trailing silence trimming, SRT timing shift, SRT/VTT conversion, guides, responsive UI, SEO metadata, sitemap and robots.
- **Still not included:** exact codec/bitrate probing, waveform editing, multi-track audio mixing, batch video transcoding, arbitrary MP4 export, guaranteed target-size video output and advanced subtitle overlap repair. MediaRecorder compression is real-time, exports WebM when supported, and only estimates the target size; it cannot guarantee an exact file size. Audio format decoding depends on browser support.
- **EXIF note:** Canvas re-encoding creates a clean image copy and normally omits common metadata, but this is not a forensic guarantee for every format/browser.
- **Image conversion note:** output format support depends on the browser. AVIF export is not included in the UI because browser support varies.

## Before production

1. Replace the placeholder contact information and have Privacy/Terms reviewed.
2. Set the canonical domain if it changes from `nitetubehd.com`.
3. Test all operations with large and small files on Chrome, Firefox, Safari and mobile browsers.
4. Add error reporting that does not upload user media.
5. Add actual before/after previews, progress reporting and cancellation.
6. Review accessibility, security headers, rate-limiting for any future server endpoints and AdSense policy before enabling ads.

No database, login system or server-side file upload is required for the included local operations.
