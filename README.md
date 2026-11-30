# iodye

> **Tools for everyone. Everywhere.**  
> https://iodye.com

**iodye** is an international, chat-first platform for everyday software tools. Instead of browsing cluttered directories or searching through traditional landing pages, users describe what they want to accomplish in natural language, and iodye instantly connects them to the right tool.

---

## ✨ Features

- **Chat-First Discovery:** Intelligent local tool matching with fuzzy search, synonyms, and relevance scoring. Zero external LLM latency or cost.
- **Privacy-First (On-Device Processing):** All tools process data locally in your browser using modern Web APIs and HTML5 Canvas. Zero file uploads to servers.
- **Minimal, Modern Design:** Built with Tailwind CSS, featuring seamless dark and light modes, responsive layouts, and accessible UI.
- **Fast Static Delivery:** Static HTML/JS export deployed globally on Cloudflare Pages edge network.
- **Buy Me a Coffee Support:** Voluntary creator support integration with smart dismissal cooldown.

---

## 🛠️ Built-in Tools

1. **Word Counter** (`/tools/word-counter`)
   - Real-time word, character, sentence, and paragraph counts.
   - Reading time and speaking time estimators.
   - Case conversion tools (UPPERCASE, lowercase, Title Case, etc.).
   - Text analysis with top keyword frequency.

2. **QR Code Generator** (`/tools/qr-code-generator`)
   - Multiple data types: URLs, plain text, Wi-Fi configuration, email, vCard contacts, SMS, and phone numbers.
   - Customizable foreground & background colors, margins, and error correction levels (L, M, Q, H).
   - High-resolution PNG and SVG vector downloads.

3. **Image Studio** (`/tools/image-editor`)
   - **Photoshop-Style Crop:** Interactive mouse drag & drop cropping overlay with rule-of-thirds grid, corner brackets, and aspect ratio presets (Freeform, 1:1, 16:9, 9:16, 4:3, 3:2).
   - **Rotate & Flip:** 90° clockwise/counter-clockwise, free angle slider (-180° to +180°), and horizontal/vertical flips.
   - **Tuning & Filters:** Brightness, contrast, saturation, grayscale, sepia, and blur.
   - **Multi-Format:** Accepts JPEG, PNG, WebP, AVIF, GIF, SVG, BMP, ICO; exports to JPEG, PNG, WebP.
   - **Target File Size Compression:** Specify desired file sizes (50 KB, 100 KB, 250 KB, 500 KB, 1 MB, 2 MB, or custom KB) with automated binary-search quality tuning and resolution scaling.
   - **Smart Memory Safety:** Informs users when files exceed 50 MB and prevents browser crashes on files over 100 MB.

---

## 🚀 Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router, Static Export `output: 'export'`)
- **UI Library:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (Strict Mode)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Testing:** [Vitest](https://vitest.dev/) (32 unit tests passing)
- **Deployment:** [Cloudflare Pages](https://pages.cloudflare.com/) (Edge Hosting)

---

## 💻 Local Development

### 1. Clone the repository
```bash
git clone https://github.com/itsnaimsiddiqui/iodye.git
cd iodye
```

### 2. Install dependencies
```bash
npm install
```

### 3. Run development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run tests
```bash
npm run test
```

### 5. Build production static export
```bash
npm run build
```
Static files will be generated in the `./out` directory.

---

## ☁️ Cloudflare Pages Deployment

### Option 1: Cloudflare Git Integration (Recommended)
1. Go to **Cloudflare Dashboard** → **Workers & Pages** → **Create Application** → **Pages** → **Connect to Git**.
2. Select `itsnaimsiddiqui/iodye`.
3. Set the build configuration:
   - **Framework preset:** `Next.js (Static HTML Export)` or `None`
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
   - **Root directory:** `/`
   - **Environment variable:** `NODE_VERSION` = `20`
4. Click **Save and Deploy**.

### Option 2: Wrangler CLI Deployment
```bash
npm run build
npm run deploy
```

---

## 🌐 Custom Domain Setup (`iodye.com`)

1. In the Cloudflare Pages dashboard for your `iodye` project, navigate to **Custom domains**.
2. Click **Set up a custom domain**.
3. Enter `iodye.com` and follow the prompt to automatically configure DNS records and SSL.
4. Repeat for `www.iodye.com` (redirects automatically).

---

## 📄 License

MIT © [iodye](https://iodye.com)
