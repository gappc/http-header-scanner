# HTTP Header Scanner

Scan HTTP response headers for unusual keys, hidden hiring content, and easter eggs. This browser extension helps you discover interesting things hidden in the headers of the websites you visit.

## Features

- **Automatic Scanning**: Monitors all HTTP response headers in the background.
- **Interesting Header Detection**:
  - **Hiring Keywords**: Flags headers containing keywords like "hiring", "job", "career", etc.
  - **ASCII Art**: Detects potential ASCII art or patterns in header values.
  - **Non-Standard Headers**: Identifies custom `X-` headers and other non-standard entries.
  - **Unusual Length**: Flags unusually long header values that might contain hidden messages.
- **Tab-Specific Findings**: View findings specifically for the current tab.
- **Custom Ignore List**: Easily add headers to an ignore list to prevent them from being flagged in the future.
- **Badge Notifications**: Displays the number of findings for each tab on the extension icon.

## Tech Stack

- **TypeScript**: For robust and type-safe code.
- **Vite**: Modern build tool for fast development and optimized builds.
- **Manifest V3**: Using the latest Chrome extension standards.
- **Chrome Storage**: For persisting user settings and ignore lists.

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/)

### Steps

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd http-header-extension
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```
   The built extension will be in the `dist` directory.

## Loading into Chrome

1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** in the top right corner.
3. Click **Load unpacked** and select the `dist` directory in the project folder.

## Usage

1. Once installed, navigate to any website.
2. The extension icon will show a badge if any interesting headers are detected.
3. Click the extension icon to view the findings for the current tab.
4. Use the **Ignore** button next to a header to add it to your personal ignore list.
5. Manage your ignore list from the settings within the popup.

## Scripts

- `npm run dev`: Build and watch for changes.
- `npm run build`: Build the extension for production.
- `npm run typecheck`: Run TypeScript type checking.

## License

[MIT](LICENSE)

---

> [!NOTE]
> This entire project was **vibe coded**. ✨
