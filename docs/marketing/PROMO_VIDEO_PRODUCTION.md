# DockerLearn Promotional Video Production Kit

> **Environment Note (Verified Status):** `ffmpeg` is not installed in the current Windows workspace environment, and no studio voiceover audio files exist in this repository. Accordingly, this production kit provides final scripts, shot lists, caption text, and `scripts/capture-promo-assets.mjs` (a Playwright browser capture script for raw 1920x1080 frames and `.webm` walkthrough footage). Do not claim an audio-mixed `.mp4` exists until assembled on a workstation with FFmpeg installed.

## 1. Main Launch Video Script (75 Seconds — Storyboarded)

| Scene | Time | Visual Route / Subject | On-Screen Callout | Voiceover |
| --- | --- | --- | --- | --- |
| 01 | 0:00-0:10 | `/` Home Hero + animated `DockerArchitectureSvg` | `Understand Docker. Visually.` | "Most tutorials tell you to copy `docker run` and hope it works. DockerLearn shows you what actually changes underneath." |
| 02 | 0:10-0:22 | `/` Dockerfile-to-Container Flow SVG | `Dockerfile -> BuildKit -> Image -> Container` | "Watch source files flow through `.dockerignore` and BuildKit into locked read-only layers, before launching inside an isolated container." |
| 03 | 0:22-0:36 | `/docs/docker-networking/docker-dns-resolution` | `127.0.0.11 DNS + veth Bridge` | "74 interactive lessons cover fundamentals through production deployments with clear 2D technical diagrams and real multi-stack Node, Python, and Go code." |
| 04 | 0:36-0:52 | `/projects?project=lab-04` (Steps 1 -> 4 -> 6) | `Architecture evolves per command` | "In Guided Projects, every single command evolves the diagram step by step: watch empty bridges add Mongo, trace `veth` packets, and separate outbound NAT from inbound ports." |
| 05 | 0:52-1:04 | `/tools/visualizer` + `/commands` | `138 CLI commands + PDF export` | "Practice safely inside the simulated CLI and Build Visualizer, search 138 commands, or export a custom two-column PDF cheat sheet in one click." |
| 06 | 1:04-1:15 | `/profile` Hex Badges + `/docs` Closing | `Free · Open Curriculum` | "Start from Lesson 1 today, track your progress locally or with badges, and make Docker finally click." |

## 2. 30-Second Developer Cut

- **0:00-0:08 (`/`):** "Tired of Docker errors you cannot picture?" (Show hero architecture diagram stepping Client -> containerd -> runc).
- **0:08-0:18 (`/projects?project=lab-04`):** "DockerLearn lets your architecture evolve live step by step — see `eth0`, `veth`, bridges, and NAT clicks instantly."
- **0:18-0:30 (`/commands` + `/tools/dockerfile-builder`):** "74 visual lessons, 8 guided labs, and 138 CLI references with instant PDF export. Try Lesson 1 now."

## 3. 15-Second Short / Reel Hook

- **0:00-0:04:** "Why does `localhost` break inside Docker containers?" (Zoom on `/projects?project=lab-04` step 4).
- **0:04-0:11:** "Inside a container, `localhost` points to itself — custom bridge DNS (`127.0.0.11`) connects `api` -> `veth` -> `bridge` -> `mongo`."
- **0:11-0:15:** "Learn how Docker really works visually at DockerLearn."

## 4. SRT Captions Draft (`promo-main.srt`)

```srt
1
00:00:00,000 --> 00:00:10,000
Most tutorials tell you to copy docker run commands without showing what happens underneath.

2
00:00:10,000 --> 00:00:22,000
Watch source files pass through BuildKit into immutable layers and isolated runtime containers.

3
00:00:22,000 --> 00:00:36,000
Explore 74 interactive lessons across 9 chapters with multi-stack Node, Python, and Go examples.

4
00:00:36,000 --> 00:00:52,000
Follow 8 Guided Projects where every single Docker command updates the architecture diagram live.

5
00:00:52,000 --> 00:01:04,000
Test commands safely in the simulated visualizer or export any CLI category as an A4 PDF cheat sheet.

6
00:01:04,000 --> 00:01:15,000
Start Lesson 1 today on DockerLearn and understand containers visually.
```

## 5. Automated Asset Capture + FFmpeg Assembly Commands

First generate real 1920x1080 PNG keyframes and a raw Playwright `.webm` capture directly from your local build:

```bash
npm run build
node scripts/capture-promo-assets.mjs
```

Once captured (outputs written to `output/promo/`), assemble into a social-ready `1080p` MP4 with crisp crossfades on any machine with FFmpeg:

```bash
ffmpeg -y \
  -i output/promo/walkthrough.webm \
  -vf "fps=30,scale=1920:1080:flags=lanczos" \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -movflags +faststart \
  output/promo/dockerlearn-launch-1080p.mp4
```
