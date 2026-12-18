# DockerLearn Launch & Marketing Plan

## 1. Product Positioning

**Headline:** Understand Docker. Visually.
**Supporting Pitch:** DockerLearn helps absolute beginners and working engineers build mental models for containers, OverlayFS layers, virtual Ethernet networking, volumes, and production deployments through 74 visual lessons, step-by-step evolving 2D architecture projects, and 138 CLI references.

## 2. Target Audiences

1. **Web Developers & Students (Beginners):** Struggling with "works on my machine", cryptic `ECONNREFUSED localhost` database errors, or confusing `Dockerfile` build caching.
2. **Backend & MERN Engineers (Intermediate):** Wiring Nginx reverse proxies, isolating private database bridges (`--internal`), multi-stage TypeScript builds, and Compose `service_healthy` gates.
3. **Production Teams (Advanced):** Securing non-root UID containers, SSH Docker contexts, TLS proxies on EC2, and log rotation.

## 3. Social Media & Launch Copy

### YouTube Title & Description
- **Title:** How Docker Actually Works Inside (Visual Guide, 74 Lessons & 8 Projects)
- **Description:**
  Most Docker tutorials dump CLI flags on you without showing what happens inside the Linux host. In DockerLearn, every lesson pairs plain English explanations with animated 2D architecture diagrams, step-by-step evolving Guided Projects, a simulated CLI terminal, and 138 searchable commands (including one-click A4 PDF cheat sheet export).
  No account required to read or practice. Progress saves automatically in your browser, with optional GitHub-inspired profile badges.

### LinkedIn Post
> Beginners rarely quit Docker because commands are hard. They quit because no one shows what changes inside the Linux host when you press Enter.
>
> We rebuilt DockerLearn around progressive visual mental models:
> - 74 visual lessons across 9 structured chapters (multi-stack examples in Node.js, Python, and Go)
> - 8 guided projects where the 2D architecture evolves step by step alongside every command
> - 138 searchable Docker CLI command cards with instant PDF & Markdown cheat sheet export
> - Dockerfile Builder, Layer Visualizer, and a clearly labeled browser-simulated CLI playground
>
> Explore every lesson free with zero signup friction.

### Instagram / Short-Form Caption
> Stop memorizing Docker commands blindly. Watch `docker build`, OverlayFS layers, `veth` bridges, and NAT port forwarding click into place visually. 74 lessons + 8 progressive projects on DockerLearn.

## 4. Thumbnail Design Specification (`1280x720`)

- **Background:** Warm light paper `#FAF7F2` (or crisp slate dark `#111214`) matching DockerLearn design tokens.
- **Left Focal Text (45% width):** Heavy Display Headline `"DOCKER"` + terracotta `#D25B31` accent line `"FINALLY MAKES SENSE"` (3-4 words max, 72px crisp bold).
- **Right Visual (55% width):** Cropped high-DPI screenshot of `DockerArchitectureSvg` or `lab-04` bridge DNS packet flow (`api -> eth0 -> veth -> br-mern-net -> mongo`), subtle soft elevation shadow, crisp container IP badges (`172.19.0.2`).
- **Avoid:** Fake explosion effects, stock robot faces, tiny unreadable 12-word bullet lists.
