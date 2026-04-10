# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Query Lens** is a Firefox addon for inspecting, editing, filtering, and managing URL query parameters. Users can view all query params from the current page's URL, edit values in-place, star frequently-used keys, hide unwanted keys, and copy the modified URL or individual components.

- **Manifest version:** 2 (deprecated but still standard for this addon)
- **Permissions:** activeTab, clipboardWrite, tabs, storage
- **Architecture:** Single popup (380px wide) with two views: main (parameter list) and manage (starred/hidden preferences)

## Architecture & Code Organization

### Core Files

**popup.html**
- Structure for two distinct views: `viewMain` and `viewManage`
- Main view: header (logo, param count, action buttons) → URL bar → search box → params list → add row → footer
- Manage view: back button + starred/hidden sections
- All UI except the script tag is in the HTML; JS builds param rows dynamically

**popup.js** (367 lines)
- **State:** `currentUrl`, `params` (array), `starred` (Set), `hidden` (Set)
- **Initialization:** `init()` loads stored prefs, queries active tab, parses URL, renders
- **URL handling:** `parseUrl()` (extract params), `buildUrl()` (reconstruct), `buildQueryString()` (query only)
- **Two render functions:**
  - `render()` — main view: filters params by search + hidden status, sorts starred to top, attaches event listeners
  - `renderManage()` — manage view: lists starred/hidden keys with unstar/unhide buttons
- **View switching:** `showMain()` / `showManage()` toggle display
- **Persistence:** `savePrefs()` syncs starred/hidden to browser.storage.local
- **Event flow:** All event listeners are attached in render() functions (they're re-attached on each render)

**popup.css** (274 lines)
- CSS variables for dark theme: `--bg`, `--surface`, `--border`, `--accent` (green), `--danger` (red), `--star` (gold)
- Fixed width popup (380px)
- No preprocessor; vanilla CSS with flexbox layout
- Icons are inline SVGs, not image files

### Key Interactions

1. **Parameter Editing:** User types in `.param-value` input → `change` event → updates `params[idx].value` (no immediate persistence, only in-memory)
2. **Star/Unstar:** Click `.param-star` → toggle in `starred` Set → `savePrefs()` → `render()`
3. **Hide/Unhide:** Click `.hide-btn` → add to `hidden` Set → `savePrefs()` → `render()`
4. **Add Parameter:** Fill `newKey` + `newValue`, press Enter or click add button → `addParam()` → append to `params` → `render()`
5. **Navigation:** Click `.btnNavigate` → `buildUrl()` → `browser.tabs.update()`
6. **Copy Operations:** Various buttons call `copyText()` (tries clipboard API, falls back to execCommand)

### Storage

- **Persisted:** `starred` and `hidden` Sets (stored as arrays)
- **Non-persisted:** `params` array (rebuilt from URL on each popup open)
- Errors in storage operations are silently ignored (graceful fallback)

## Development & Testing

### Running/Testing

There is no build step, linter, or test runner. The addon runs directly:

1. **Install in Firefox (development):**
   - Open `about:debugging#/runtime/this-firefox`
   - Click "Load Temporary Add-on"
   - Select `manifest.json`

2. **Test manually:**
   - Navigate to any URL with query params (e.g., `https://example.com?foo=bar&baz=qux`)
   - Click the Query Lens icon (magnifying glass)
   - Verify params parse and display correctly

3. **Local testing workflow:**
   - Edit files
   - Reload the addon (via about:debugging or simply close and reopen the popup)
   - Test in the popup

### Code Style & Conventions

- **JavaScript:** Vanilla ES6+, no bundler or dependencies
- **Formatting:** 2-space indents, no semicolons in some places (intentional style)
- **Comments:** Section headers use `// ── Section Name ──` format
- **HTML escaping:** All user-facing text uses `escHtml()` to prevent XSS
- **Event binding:** Listeners are attached in render functions; no delegated events (re-attach on each render)
- **CSS variables:** All colors/fonts defined in `:root`; no hardcoded values

## Important Notes

### Re-rendering Behavior

The render functions completely rebuild the DOM for the params list and manage lists. This means:
- Event listeners are **re-attached on each render** — listeners from previous renders are garbage-collected
- Performance is fine for typical URL param counts (< 100 params)
- State is preserved in `params`, `starred`, `hidden` across renders

### URL State & Persistence

- `params` is **not** persisted; it's rebuilt from the current tab's URL on each popup open
- If the user edits params and then refreshes the browser, changes are lost (by design—params are ephemeral until navigation)
- `starred` and `hidden` are **persisted** and apply globally across all URLs
- The "modified URL" is computed in-memory via `buildUrl()` but not committed to the tab until the user clicks "Navigate"

### Edge Cases

- **Multiple params with same key:** URL parser supports this; when copied as JSON, multiple values are collapsed into arrays
- **Special characters in keys/values:** Properly encoded/decoded via `encodeURIComponent()` and URL APIs
- **Empty params:** If URL has no query string, empty state is shown
- **Storage unavailable:** Code silently catches storage errors; addon still works without persistence

## Common Tasks

### Add a New Feature
1. Extend the HTML (add button/input to appropriate view)
2. Add state if needed (update State section comment)
3. Add event listener in render/init
4. Update render functions to include new element
5. Test manually by reloading addon in about:debugging

### Modify Styling
- Edit `popup.css`
- Update CSS variables in `:root` if adding new colors/fonts
- Test by reloading popup

### Change Permission or Addon Metadata
- Edit `manifest.json`
- Test by reloading addon in about:debugging

### Debug
- Use `console.log()` in popup.js
- View logs via Browser Console (Ctrl+Shift+K) → select the Query Lens addon context
- Inspect popup DOM via about:debugging → Inspector tab for Query Lens

## Manifest Version Note

This addon uses Manifest Version 2, which is deprecated in favor of Manifest V3. If modernizing is needed, the following would need updating:
- `browser_action` → `action`
- `browser.tabs.update()` → same (works in both versions)
- `browser.storage.local` → same (works in both versions)
- Permissions model is largely the same

For now, MV2 is maintained for compatibility with existing Firefox builds that still support it.
