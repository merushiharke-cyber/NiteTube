export const tools = [
 {slug:'image-compressor',name:'Image Compressor',category:'Images',description:'Compress one image or an entire batch while controlling quality.',icon:'🗜️',tag:'Batch ready'},
 {slug:'image-converter',name:'Image Converter',category:'Images',description:'Convert JPG, PNG, WebP and AVIF-compatible browser formats.',icon:'🔁'},
 {slug:'image-resizer',name:'Image Resizer',category:'Images',description:'Resize images by dimensions or percentage and export cleanly.',icon:'↔️'},
 {slug:'metadata-inspector',name:'Image Metadata & Privacy',category:'Images',description:'Export a clean PNG copy that normally omits common EXIF metadata.',icon:'🛡️'},
 {slug:'video-compressor',name:'Target-size Video Compressor',category:'Video',description:'Choose a target size and create a smaller video in your browser.',icon:'🎞️',tag:'Advanced'},
 {slug:'video-analyzer',name:'Video Analyzer',category:'Video',description:'Inspect duration, dimensions, frame rate where available and file details.',icon:'🔎'},
 {slug:'thumbnail-extractor',name:'Thumbnail Extractor',category:'Video',description:'Capture a frame from a video and download it as an image.',icon:'🖼️'},
 {slug:'audio-converter',name:'Audio Converter',category:'Audio',description:'Convert supported browser-playable audio to WAV.',icon:'🎧'},
 {slug:'audio-cleanup',name:'Audio Cleanup',category:'Audio',description:'Normalize audio volume and trim silence with local processing.',icon:'🎚️'},
 {slug:'subtitle-repair',name:'Subtitle Repair Toolkit',category:'Subtitles',description:'Shift subtitle timing, fix overlaps and convert SRT and VTT.',icon:'💬',tag:'Creator pick'},
 {slug:'subtitle-converter',name:'SRT / VTT Converter',category:'Subtitles',description:'Convert subtitle files between SRT and WebVTT formats.',icon:'📝'},
 {slug:'media-compatibility',name:'Media Compatibility Checker',category:'Utilities',description:'Review media properties and practical compatibility tips.',icon:'✅'},
 {slug:'social-presets',name:'Social Media Resizer',category:'Creator tools',description:'Prepare images for common social-media dimensions.',icon:'📱'},
 {slug:'podcast-toolkit',name:'Podcast Toolkit',category:'Creator tools',description:'Inspect, trim and export audio in a browser-friendly format.',icon:'🎙️'}
] as const;
export const guides = [
 {slug:'compress-images-for-web',title:'How to compress images for a faster website',description:'Choose formats, dimensions and quality without making images look blurry.'},
 {slug:'video-size-for-sharing',title:'How to reduce video size for sharing',description:'Understand resolution, bitrate and why device limits matter.'},
 {slug:'fix-srt-subtitles',title:'How to fix SRT subtitle timing',description:'Shift subtitle timestamps and repair common formatting problems.'},
 {slug:'remove-photo-metadata',title:'How to remove location data from photos',description:'Understand EXIF metadata and make a clean copy before sharing.'}
] as const;
