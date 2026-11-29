# Higgsfield clips for the site

Two short looping clips sit behind the **Services** and **Contact** section headers
(`<VideoAccent />`). Until real clips are added, those spots show a soft gradient.

## Rules for every clip

- Abstract only: **no people, no text or logos, no products or screens**. It's a backdrop,
  not content.
- Light, white or very pale palette (the site background is white). Soft grey, pearl, a
  hint of cool blue at most.
- Slow, calm motion. **6–8 seconds**, made to loop seamlessly (first and last frames match).
- Landscape 16:9, at least 1280 px wide.

## Prompts

**1. Services backdrop**

> Slow-moving abstract ribbons of frosted glass and soft white light on a pure white
> background, gentle refractions and subtle pearl-grey shadows, minimal and premium,
> shallow depth of field, calm continuous motion, seamless loop, no text, no people,
> no objects, 16:9, 6 seconds.

**2. Contact / call-to-action backdrop**

> Calm, soft gradient light drifting slowly across a white studio backdrop, faint pale
> blue and warm grey glows blending like mist, very minimal, airy, premium tech
> aesthetic, seamless loop, no text, no people, no objects, 16:9, 6 seconds.

**3. (optional) Why us**

> Macro shot of smooth translucent white glass shapes slowly rotating, soft caustic light
> patterns on a white surface, clean and minimal, seamless loop, no text, no people,
> 16:9, 6 seconds.

## Adding a clip (encoding)

Put the downloaded file somewhere outside the repo, then run (needs `ffmpeg`):

```bash
# H.264 MP4 (every browser), no audio, 1280 px wide
ffmpeg -i clip.mp4 -an -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -movflags +faststart public/media/services.mp4
# WebM/VP9 (smaller, used first where supported)
ffmpeg -i clip.mp4 -an -vf scale=1280:-2 -c:v libvpx-vp9 -crf 38 -b:v 0 public/media/services.webm
# Poster (shown on phones, Save-Data and reduced motion)
ffmpeg -i clip.mp4 -frames:v 1 -vf scale=1280:-2 -c:v libwebp -quality 70 public/media/services-poster.webp
ls -lh public/media/   # each video must be ≤ 1.5 MB — raise -crf if not
```

Then pass the files to the component, e.g. in `src/components/sections/Services.astro`:

```astro
<VideoAccent mp4="/media/services.mp4" webm="/media/services.webm" poster="/media/services-poster.webp" />
```
