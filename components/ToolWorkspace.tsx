"use client";
import { useState } from "react";
import imageCompression from "browser-image-compression";
import JSZip from "jszip";

const fmt = (n: number) =>
  n < 1024
    ? `${n} B`
    : n < 1048576
      ? `${(n / 1024).toFixed(1)} KB`
      : `${(n / 1048576).toFixed(2)} MB`;
function parseTime(s: string) {
  const m = s.replace(",", ".").match(/(\d+):(\d{2}):(\d{2})[,.](\d{3})/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : 0;
}
function timecode(t: number, comma = true) {
  t = Math.max(0, t);
  const h = Math.floor(t / 3600),
    m = Math.floor((t % 3600) / 60),
    s = Math.floor(t % 60),
    ms = Math.floor((t % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${comma ? "," : "."}${String(ms).padStart(3, "0")}`;
}
function shiftSubs(input: string, delta: number) {
  return input.replace(
    /(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/g,
    (_, a, b) =>
      `${timecode(parseTime(a) + delta)} --> ${timecode(parseTime(b) + delta)}`,
  );
}
function srtToVtt(s: string) {
  return (
    "WEBVTT\n\n" +
    s
      .replace(/^\s*\d+\s*$/gm, "")
      .replace(/,/g, ".")
      .trim()
  );
}
function vttToSrt(s: string) {
  return s
    .replace(/^WEBVTT[^\n]*\n+/, "")
    .replace(/\./g, ",")
    .trim()
    .split(/\n\s*\n/)
    .map((b, i) => `${i + 1}\n${b}`)
    .join("\n\n");
}
function encodeWav(buffer: AudioBuffer) {
  const channels = buffer.numberOfChannels,
    samples = buffer.length,
    rate = buffer.sampleRate,
    bytes = 44 + samples * channels * 2,
    ab = new ArrayBuffer(bytes),
    v = new DataView(ab);
  const write = (o: number, t: string) => {
    for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i));
  };
  write(0, "RIFF");
  v.setUint32(4, bytes - 8, true);
  write(8, "WAVE");
  write(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, channels, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * channels * 2, true);
  v.setUint16(32, channels * 2, true);
  v.setUint16(34, 16, true);
  write(36, "data");
  v.setUint32(40, bytes - 44, true);
  let p = 44;
  for (let i = 0; i < samples; i++)
    for (let c = 0; c < channels; c++) {
      const x = Math.max(-1, Math.min(1, buffer.getChannelData(c)[i]));
      v.setInt16(p, x < 0 ? x * 32768 : x * 32767, true);
      p += 2;
    }
  return new Blob([ab], { type: "audio/wav" });
}
function download(blob: Blob, name: string) {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1500);
}
async function canvasFile(
  file: File,
  w: number,
  h: number,
  type: string,
  quality = 0.9,
) {
  const img = new Image(),
    url = URL.createObjectURL(file);
  try {
    await new Promise<void>((r, j) => {
      img.onload = () => r();
      img.onerror = () => j(new Error("Could not read this image"));
      img.src = url;
    });
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((r, j) =>
      c.toBlob(
        (b) =>
          b
            ? r(b)
            : j(new Error("Export format is not supported by this browser")),
        type,
        quality,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ToolWorkspace({ slug }: { slug: string }) {
  const [files, setFiles] = useState<File[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [quality, setQuality] = useState(78),
    [target, setTarget] = useState("50"),
    [imageTarget, setImageTarget] = useState("1.5"),
    [format, setFormat] = useState("image/webp"),
    [width, setWidth] = useState("1080"),
    [height, setHeight] = useState("1080"),
    [subText, setSubText] = useState(""),
    [offset, setOffset] = useState("0"),
    [frame, setFrame] = useState("1");
  const accept =
    slug.includes("image") ||
    slug === "metadata-inspector" ||
    slug === "social-presets"
      ? "image/*"
      : slug.includes("subtitle")
        ? ".srt,.vtt,text/plain"
        : slug.includes("audio")
          ? "audio/*"
          : "video/*,audio/*";
  function setPicked(list: FileList | null) {
    if (!list) return;
    setFiles(Array.from(list));
    setMessage("");
  }
  async function run() {
    if (!files.length) {
      setMessage("Choose one or more files first.");
      return;
    }
    setBusy(true);
    setMessage("Working locally in your browser…");
    try {
      if (slug === "image-compressor") {
        const zip = new JSZip();
        let saved = 0;
        for (const f of files) {
          const blob = await imageCompression(f, {
            maxSizeMB: Math.max(0.05, Number(imageTarget)),
            maxWidthOrHeight: 4096,
            useWebWorker: true,
            initialQuality: quality / 100,
          });
          zip.file(
            f.name.replace(/\.[^.]+$/, "") +
              "-compressed." +
              (blob.type.split("/")[1] || "jpg"),
            blob,
          );
          saved += f.size - blob.size;
        }
        if (files.length === 1) {
          const b = await imageCompression(files[0], {
            maxSizeMB: Math.max(0.05, Number(imageTarget)),
            maxWidthOrHeight: 4096,
            useWebWorker: true,
            initialQuality: quality / 100,
          });
          download(
            b,
            files[0].name.replace(/\.[^.]+$/, "") +
              "-compressed." +
              (b.type.split("/")[1] || "jpg"),
          );
          setMessage(
            `Original: ${fmt(files[0].size)}\nCompressed: ${fmt(b.size)}\nSaved: ${fmt(files[0].size - b.size)} (${Math.max(0, (1 - b.size / files[0].size) * 100).toFixed(1)}%)`,
          );
        } else {
          const b = await zip.generateAsync({ type: "blob" });
          download(b, "nitetube-compressed-images.zip");
          setMessage(
            `${files.length} images compressed. Approximate total savings: ${fmt(saved)}. ZIP downloaded.`,
          );
        }
      } else if (
        [
          "image-converter",
          "image-resizer",
          "social-presets",
          "metadata-inspector",
        ].includes(slug)
      ) {
        const zip = new JSZip();
        const dimensions: string[] = [];
        for (const f of files) {
          const im = new Image(),
            u = URL.createObjectURL(f);
          await new Promise<void>((r, j) => {
            im.onload = () => r();
            im.onerror = () => j(new Error("Unable to load image"));
            im.src = u;
          });
          let w = im.naturalWidth,
            h = im.naturalHeight;
          dimensions.push(`${im.naturalWidth} × ${im.naturalHeight}`);
          if (slug === "image-resizer" || slug === "social-presets") {
            w = Number(width) || w;
            h = Number(height) || h;
          }
          const mime = slug === "metadata-inspector" ? "image/png" : format;
          const b = await canvasFile(f, w, h, mime, quality / 100);
          zip.file(
            f.name.replace(/\.[^.]+$/, "") +
              (slug === "metadata-inspector" ? "-clean" : "-converted") +
              "." +
              (mime.split("/")[1] === "jpeg" ? "jpg" : mime.split("/")[1]),
            b,
          );
          URL.revokeObjectURL(u);
        }
        if (files.length === 1) {
          const entry = Object.values(zip.files)[0];
          if (!entry) throw new Error("No image output was created.");
          const b = await entry.async("blob");
          download(b, entry.name);
          setMessage(
            `Exported ${entry.name}. Original dimensions: ${dimensions[0]}. Canvas re-encoding normally omits common EXIF metadata; verify the result before sharing.`,
          );
        } else {
          download(
            await zip.generateAsync({ type: "blob" }),
            "nitetube-image-exports.zip",
          );
          setMessage(`${files.length} files exported to ZIP.`);
        }
      } else if (slug === "video-analyzer" || slug === "media-compatibility") {
        const f = files[0],
          u = URL.createObjectURL(f),
          el = document.createElement("video");
        el.preload = "metadata";
        await new Promise<void>((r, j) => {
          el.onloadedmetadata = () => r();
          el.onerror = () =>
            j(new Error("Browser could not read video metadata"));
          el.src = u;
        });
        setMessage(
          `File: ${f.name}\nSize: ${fmt(f.size)}\nType: ${f.type || "Unknown"}\nDuration: ${el.duration.toFixed(2)} seconds\nDimensions: ${el.videoWidth} × ${el.videoHeight}\n\nCodec and bitrate are not exposed consistently by browsers.`,
        );
        URL.revokeObjectURL(u);
      } else if (
        ["audio-converter", "audio-cleanup", "podcast-toolkit"].includes(slug)
      ) {
        const f = files[0],
          ctx = new AudioContext(),
          ab = await f.arrayBuffer(),
          decoded = await ctx.decodeAudioData(ab);
        let output = decoded;
        if (slug !== "audio-converter") {
          const channels = Array.from(
            { length: decoded.numberOfChannels },
            (_, c) => decoded.getChannelData(c),
          );
          let peak = 0;
          for (const ch of channels)
            for (const x of ch) peak = Math.max(peak, Math.abs(x));
          const gain = peak > 0 ? Math.min(4, 0.95 / peak) : 1;
          const trim = slug === "audio-cleanup";
          let start = 0,
            end = decoded.length;
          if (trim) {
            const threshold = 0.012;
            while (
              start < end &&
              channels.every((ch) => Math.abs(ch[start]) < threshold)
            )
              start++;
            while (
              end > start &&
              channels.every((ch) => Math.abs(ch[end - 1]) < threshold)
            )
              end--;
          }
          const len = Math.max(1, end - start),
            off = ctx.createBuffer(
              decoded.numberOfChannels,
              len,
              decoded.sampleRate,
            );
          for (let c = 0; c < decoded.numberOfChannels; c++)
            off.copyToChannel(
              channels[c].slice(start, end).map((x) => x * gain),
              c,
            );
          output = off;
        }
        const wav = encodeWav(output);
        download(
          wav,
          f.name.replace(/\.[^.]+$/, "") +
            (slug === "audio-cleanup" ? "-cleaned" : "-converted") +
            ".wav",
        );
        await ctx.close();
        setMessage(
          `Exported WAV audio. Duration: ${output.duration.toFixed(2)} seconds. ${slug === "audio-cleanup" ? "Leading/trailing silence trimmed and peak level normalized." : "Decoded and exported as uncompressed WAV."}`,
        );
      } else if (slug === "video-compressor") {
        const f = files[0],
          u = URL.createObjectURL(f),
          v = document.createElement("video");
        v.src = u;
        v.muted = false;
        v.playsInline = true;
        await new Promise<void>((r, j) => {
          v.onloadedmetadata = () => r();
          v.onerror = () =>
            j(new Error("Browser cannot play this video format"));
          v.load();
        });
        const stream = (
          v as HTMLVideoElement & { captureStream?: () => MediaStream }
        ).captureStream?.();
        if (!stream || !window.MediaRecorder)
          throw new Error(
            "This browser does not support local video recording. Try the latest Chrome or Edge.",
          );
        const mb = Math.max(1, Number(target) || 50),
          bps = Math.max(
            180000,
            Math.min(
              8000000,
              ((mb * 8 * 1024 * 1024) / Math.max(1, v.duration)) * 0.9,
            ),
          );
        const mime = [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
        ].find((x) => MediaRecorder.isTypeSupported(x));
        if (!mime)
          throw new Error("No supported WebM recording codec was found.");
        const recorder = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: bps,
        });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        const done = new Promise<void>((r, j) => {
          recorder.onstop = () => r();
          recorder.onerror = () => j(new Error("Recording failed"));
        });
        recorder.start(1000);
        await v.play();
        await new Promise<void>((r) => {
          v.onended = () => r();
        });
        recorder.stop();
        await done;
        const out = new Blob(chunks, { type: mime });
        download(out, f.name.replace(/\.[^.]+$/, "") + "-compressed.webm");
        URL.revokeObjectURL(u);
        setMessage(
          `Recorded WebM: ${fmt(out.size)} (target was ${mb} MB). Actual size varies with motion, audio, browser codec and bitrate. Playback runs in real time; do not close this tab.`,
        );
      } else if (slug === "thumbnail-extractor") {
        const f = files[0],
          u = URL.createObjectURL(f),
          v = document.createElement("video");
        v.src = u;
        v.muted = true;
        v.currentTime = Number(frame) || 1;
        await new Promise<void>((r, j) => {
          v.onloadeddata = () => r();
          v.onerror = () => j(new Error("Cannot read this video"));
        });
        await new Promise<void>((r) => {
          v.onseeked = () => r();
        });
        const c = document.createElement("canvas");
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        c.getContext("2d")!.drawImage(v, 0, 0);
        const b = await new Promise<Blob>((r, j) =>
          c.toBlob(
            (x) => (x ? r(x) : j(new Error("Thumbnail export failed"))),
            "image/jpeg",
            0.92,
          ),
        );
        download(b, "nitetube-video-thumbnail.jpg");
        URL.revokeObjectURL(u);
        setMessage(`Thumbnail exported at ${c.width} × ${c.height}.`);
      } else if (slug === "subtitle-repair" || slug === "subtitle-converter") {
        let s = subText;
        if (!s && files[0]) s = await files[0].text();
        if (!s)
          throw new Error("Paste subtitle text or select an SRT/VTT file.");
        let out = s;
        if (slug === "subtitle-repair") {
          out = shiftSubs(s, Number(offset) || 0);
          setMessage(
            `Adjusted subtitle timing by ${Number(offset) || 0} seconds.\nReview the result for negative timestamps and overlaps before using it.`,
          );
        } else {
          out = s.trimStart().startsWith("WEBVTT") ? vttToSrt(s) : srtToVtt(s);
          setMessage(
            "Subtitle format converted. Review the output before publishing.",
          );
        }
        setSubText(out);
        download(
          new Blob([out], { type: "text/plain;charset=utf-8" }),
          slug === "subtitle-repair"
            ? out.startsWith("WEBVTT")
              ? "subtitles-fixed.vtt"
              : "subtitles-fixed.srt"
            : "subtitles-converted." +
                (out.startsWith("WEBVTT") ? "vtt" : "srt"),
        );
      } else {
        setMessage(
          "This tool is in the toolkit roadmap. Choose an image, video, audio or subtitle tool to process a file.",
        );
      }
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Something went wrong. Try another file or browser.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="workspace">
      <label className="drop-input">
        <div style={{ fontSize: 30 }}>⬆</div>
        <b>Drop files here or browse</b>
        <small>
          Files remain on your device for supported local operations.
        </small>
        <input
          type="file"
          multiple={
            slug === "image-compressor" ||
            slug === "image-converter" ||
            slug === "image-resizer" ||
            slug === "metadata-inspector" ||
            slug === "social-presets"
          }
          accept={accept}
          onChange={(e) => setPicked(e.target.files)}
        />
      </label>
      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div key={i}>
              ✓ {f.name} · {fmt(f.size)}
            </div>
          ))}
        </div>
      )}
      {slug === "video-compressor" && (
        <div className="controls">
          <label>
            Target size (approx. MB)
            <input
              type="number"
              min="1"
              step="1"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
        </div>
      )}
      {slug === "image-compressor" && (
        <div className="controls">
          <label>
            Quality: {quality}%
            <input
              type="range"
              min="35"
              max="95"
              value={quality}
              onChange={(e) => setQuality(+e.target.value)}
            />
          </label>
          <label>
            Target max size (MB)
            <input
              type="number"
              min="0.05"
              step="0.05"
              value={imageTarget}
              onChange={(e) => setImageTarget(e.target.value)}
            />
          </label>
        </div>
      )}
      {["image-converter", "image-resizer", "social-presets"].includes(
        slug,
      ) && (
        <div className="controls">
          <label>
            Output format
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="image/webp">WebP</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
            </select>
          </label>
          <label>
            Width (px)
            <input
              value={width}
              type="number"
              onChange={(e) => setWidth(e.target.value)}
            />
          </label>
          <label>
            Height (px)
            <input
              value={height}
              type="number"
              onChange={(e) => setHeight(e.target.value)}
            />
          </label>
          <label>
            Quality {quality}%
            <input
              type="range"
              min="40"
              max="100"
              value={quality}
              onChange={(e) => setQuality(+e.target.value)}
            />
          </label>
        </div>
      )}
      {slug === "thumbnail-extractor" && (
        <div className="controls">
          <label>
            Capture time (seconds)
            <input
              type="number"
              min="0"
              step="0.5"
              value={frame}
              onChange={(e) => setFrame(e.target.value)}
            />
          </label>
        </div>
      )}
      {slug === "subtitle-repair" && (
        <div className="controls">
          <label>
            Shift timing (seconds; negative = earlier)
            <input
              type="number"
              step="0.1"
              value={offset}
              onChange={(e) => setOffset(e.target.value)}
            />
          </label>
        </div>
      )}
      {["subtitle-repair", "subtitle-converter"].includes(slug) && (
        <textarea
          value={subText}
          onChange={(e) => setSubText(e.target.value)}
          placeholder="Paste SRT or VTT subtitle content here…"
          style={{
            width: "100%",
            minHeight: 190,
            background: "#0a111c",
            border: "1px solid #34445c",
            borderRadius: 10,
            padding: 12,
            color: "#edf4ff",
            marginTop: 15,
          }}
        />
      )}
      <div className="controls">
        <button className="action" disabled={busy} onClick={run}>
          {busy
            ? "Processing…"
            : slug === "image-compressor"
              ? "Compress & download"
              : slug.includes("subtitle")
                ? "Repair / convert subtitles"
                : "Process files"}
        </button>
        <button
          className="secondary"
          onClick={() => {
            setFiles([]);
            setMessage("");
            setSubText("");
          }}
        >
          Clear
        </button>
      </div>
      {message && (
        <div className="result" role="status">
          {message}
        </div>
      )}
      <p
        className="muted"
        style={{ fontSize: 12, lineHeight: 1.6, marginTop: 18 }}
      >
        Privacy note: processing runs in your browser for the supported
        operations in this build. Large files may use substantial RAM and
        battery. Keep your original files until you verify the exported result.
      </p>
    </section>
  );
}
