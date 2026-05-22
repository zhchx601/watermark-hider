# Watermark Hider

唯識·直死の魔眼

A browser extension that automatically detects and hides webpage watermarks. Built for Chromium-based browsers (Edge, Chrome, Brave, etc.).

## Features

**Three detection modes:**

| Mode | How it works | Best for |
|------|-------------|----------|
| **Class/ID Keywords** | Injects CSS rules targeting elements whose class or id contains keywords like `watermark`, `water-mark` | DOM element watermarks with recognizable naming |
| **Text Content** | Scans text nodes and hides parent elements containing specified text (supports exact/fuzzy match) | Watermarks rendered as visible text (e.g., "Confidential", "Internal Use") |
| **Background Image** | Injects a stylesheet rule that targets `position:fixed` + `pointer-events:none` + data URI background images via `filter:opacity(0)` | Background-image-based watermarks with anti-tampering JS (common in enterprise apps) |

**Other features:**
- Per-site enable/disable toggle
- Whitelist management
- Customizable keyword and text matching
- Works on dynamically loaded content (MutationObserver)
- Settings sync across devices (Chrome Sync)

## Installation

### From Source

1. Clone or download this repository
2. Open `edge://extensions/` (Edge) or `chrome://extensions/` (Chrome)
3. Enable **Developer mode**
4. Click **Load unpacked** and select the extension folder

### From Web Store

*Coming soon*

## Usage

1. Click the extension icon in the toolbar
2. Configure detection settings for the current site:
   - **Keywords**: class/id names to match (comma-separated)
   - **Watermark text**: text content to match (comma-separated)
   - **Exact match**: toggle for exact vs. fuzzy text matching
   - **Background watermark**: enable for CSS background-image watermarks
3. Click **Save**
4. Toggle per-site enable/disable as needed

## How It Avoids Anti-Tampering

Some enterprise web apps use JavaScript to continuously monitor and restore watermark elements. This extension uses **stylesheet injection** (`filter:opacity(0)`) for background-image watermarks, which bypasses inline-style monitoring that anti-tampering scripts typically employ.

## License

MIT
