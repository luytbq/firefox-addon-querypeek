# QueryPeek

A Firefox addon for inspecting, editing, filtering, and managing URL query parameters. Quickly view all parameters from your current page's URL, edit values in-place, star frequently-used keys, hide unwanted keys, and copy the modified URL or individual components.

## Features

- **View Parameters** — See all query parameters from the current page's URL at a glance
- **Edit In-Place** — Modify parameter values directly in the popup
- **Star Frequently-Used Keys** — Mark important parameters and they'll float to the top of the list
- **Hide Unwanted Keys** — Hide parameters you don't want to see (persisted across sessions)
- **Search/Filter** — Quickly find parameters by key name
- **Copy Utilities** — Copy the full modified URL, just the query string, or individual parameter values
- **Add Parameters** — Append new parameters to your URL
- **Manage Preferences** — View and manage your starred and hidden parameters in one place

## Installation

### From Source (Development)

1. Clone or download this repository
2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
3. Click **"Load Temporary Add-on"**
4. Select the `manifest.json` file from this repository
5. The Query Lens icon (magnifying glass) will appear in your toolbar

### Usage

1. Navigate to any URL with query parameters (e.g., `https://example.com?foo=bar&baz=qux`)
2. Click the Query Lens icon in the toolbar
3. The popup shows all query parameters from the current URL
4. **Edit parameters:** Type in any value field to modify
5. **Star parameters:** Click the star icon to mark frequently-used keys (appears at the top)
6. **Hide parameters:** Click the eye icon to hide a parameter from view
7. **Add parameters:** Fill in the key and value at the bottom and press Enter
8. **Copy:** Use the copy buttons to copy the full URL, query string, or individual values
9. **Navigate:** Click "Navigate" to update the current tab with your modified URL
10. **Manage:** Click the gear icon to view and manage your starred and hidden preferences

## Project Structure

```
.
├── manifest.json       # Addon metadata and permissions (Manifest V2)
├── popup.html          # Popup UI (two views: main and manage)
├── popup.js            # Main application logic (367 lines)
├── popup.css           # Styling and layout (274 lines)
└── README.md           # This file
```

### Key Files

**manifest.json**
- Declares addon metadata, permissions, and entry points
- Permissions: `activeTab`, `clipboardWrite`, `tabs`, `storage`

**popup.html**
- Two-view structure: main parameter list view and manage preferences view
- Header with logo (eye icon 👁️), parameter count, and action buttons
- URL input bar, search box, dynamic parameter rows
- All UI is static except parameter rows (built by JavaScript)

**popup.js**
- State management: `currentUrl`, `params`, `starred`, `hidden`
- URL parsing and reconstruction
- Event handling and view rendering
- Browser storage synchronization for preferences

**popup.css**
- Dark theme with CSS variables
- Fixed 380px wide popup
- Flexbox-based layout
- Inline SVG icons (no external images)

## Development & Testing

### No Build Step Required

This addon runs directly without a bundler or build process. Just edit files and reload.

### Testing Workflow

1. **Edit a file** (e.g., `popup.js`, `popup.css`, or `popup.html`)
2. **Reload the addon** via one of these methods:
   - Go to `about:debugging#/runtime/this-firefox` and click the reload icon
   - Close and reopen the popup to reload JavaScript changes
3. **Test manually** by navigating to URLs with query params and clicking the QueryPeek icon

### Debugging

- **View console logs:** Open the Browser Console (Ctrl+Shift+K), switch context to "Query Lens"
- **Inspect the popup DOM:** Go to `about:debugging#/runtime/this-firefox`, click "Inspect" on the Query Lens addon
- **Add debug output:** Use `console.log()` statements in `popup.js`

## Code Style

- **JavaScript:** Vanilla ES6+, no dependencies
- **Formatting:** 2-space indents
- **Comments:** Section headers use `// ── Section Name ──` format
- **Security:** All user-facing text is escaped via `escHtml()` to prevent XSS
- **Event binding:** Event listeners are re-attached on each render (fine for typical URL param counts)

## Architecture Notes

### State Management

- `params` — Array of current URL parameters (rebuilt on each popup open, not persisted)
- `starred` — Set of parameter keys the user has starred (persisted to browser.storage.local)
- `hidden` — Set of parameter keys the user has hidden (persisted to browser.storage.local)

### Rendering

The addon uses two render functions:
- `render()` — Renders the main parameter list view
- `renderManage()` — Renders the preferences view

Both functions rebuild their DOM on each call. Event listeners are re-attached automatically.

### URL Handling

- Parameters are extracted from the current tab's URL using the URL API
- Modified URLs are built in-memory and only applied to the tab if the user clicks "Navigate"
- Parameter edits are not persisted; they're lost if the popup closes or the page is refreshed

## Future Improvements

This addon currently uses **Manifest Version 2**, which is deprecated. A future update could modernize it to **Manifest Version 3** with minimal code changes.

## License

Included in the repository (if applicable).

## Contributing

Found a bug or have a feature request? Please open an issue or submit a pull request.
