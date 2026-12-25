# Image Converter for Joomla

A private, browser-based image converter for Joomla, delivered as a reusable content plugin. Place the `{imageconverter}` shortcode in an article to render a full image converter where visitors can convert, resize SVGs, adjust brightness, and batch-convert images directly on their own device.

Files are processed locally in the browser using HTML5 Canvas and never uploaded to the server.

## Features

- **Shortcode driven:** Add `{imageconverter}` anywhere in article content to render a converter. Multiple shortcodes on the same page create independent converter instances.
- **Wide format support:** Read PNG, JPG/JPEG, WebP, BMP, TGA, GIF, ICO, and SVG files, and export TGA, PNG, JPG, WebP, BMP, ICO, or SVG.
- **SVG handling:** SVG files are rendered to a raster at a configurable size (1024 px on the longest side by default). SVG-to-SVG conversion with no brightness change preserves the original vector markup.
- **Brightness adjustment:** Darken or lighten from -100% to +100% with a live preview and one-click reset to 0%.
- **Quality control:** Set JPG and WebP quality from 10% to 100%.
- **ICO generation:** Create single-image Windows ICO files at 16, 32, 48, 64, 128, or 256 pixels.
- **Batch processing:** Drop or select multiple files, preview them in a grid, download files individually, remove items, or download everything as a single ZIP archive.
- **Private by design:** No uploads, server-side conversion, external CDNs, or third-party requests. Only the converter's own static CSS and JS are loaded from your site.
- **Configurable defaults:** Administrators can choose the default output format, SVG render size, quality, ICO dimensions, brightness, and whether the About section is shown.
- **Smart Search friendly:** The shortcode is stripped from `com_finder` indexer output, and the converter assets are only added to pages that actually use the shortcode.
- **Automatic updates:** The plugin manifest points to the repository's `updates.xml` feed, and GitHub Actions packages releases.
- **Enabled on install:** A fresh installation automatically enables the plugin, so the shortcode works right away.

## Supported Formats

| Direction | Formats |
| --- | --- |
| **Input** | PNG, JPG/JPEG, WebP, BMP, TGA, GIF, ICO, SVG |
| **Output** | TGA, PNG, JPG, WebP, BMP, ICO, SVG |

### Format Notes

- **TGA input:** Supports 24-bit and 32-bit true-color TGA files, both uncompressed (type 2) and run-length encoded (type 10). Other TGA variants trigger an error message.
- **TGA output:** Uncompressed 32-bit BGRA with the alpha channel preserved.
- **PNG output:** Lossless with alpha preserved.
- **JPG output:** Compressed using the selected quality; transparent pixels are flattened onto white.
- **WebP output:** Compressed using the selected quality and encoded by the browser's Canvas WebP encoder. Alpha is preserved where supported.
- **BMP output:** Uncompressed 24-bit bitmap; transparent pixels are blended onto white.
- **ICO output:** Single-image ICO with an embedded PNG payload, scaled to the selected square dimensions.
- **SVG output:** Converts SVG input with zero brightness change back to vector SVG. For raster inputs, or when brightness is applied, the converted image is embedded as a PNG inside an SVG wrapper.
- **GIF, WebP, and ICO input:** Decoded by the browser. Animated GIF/WebP files produce a single static frame.
- **SVG input:** Must be self-contained. SVG files that reference external resources may fail to rasterize because of browser canvas security restrictions.
- **Output size limits:** Rasterized SVG output is capped at 8192 pixels on its longest side to avoid oversized canvases. Very large images and batches are limited by the browser's available memory.

## Requirements

- Joomla 5.x or 6.x (tested on Joomla 6.2.2)
- PHP version required by your Joomla release (PHP 8.1 or newer for Joomla 5)
- A modern browser with HTML5 Canvas, File API, Blob, `URL.createObjectURL`, and WebP canvas encoding support (current Chrome, Edge, Firefox, and Safari)
- No database tables or additional libraries are required

## Installation

1. Download the latest installable ZIP (for example, `plg_content_imageconverter_2026.12.24.zip`) from the [Releases page](https://github.com/N6REJ/plg_content_imageconverter/releases).
2. In Joomla Administrator, go to **System → Install → Upload Package File** and install the ZIP.
3. The plugin is enabled automatically on a fresh installation. To check, go to **System → Plugins**, locate **Image Converter** in the Content group, and make sure it is enabled. Updates keep whatever enabled/disabled state you already chose.
4. Add `{imageconverter}` to an article and save it.

Alternatively, install from the command line:

```bash
php cli/joomla.php extension:install --path=/path/to/plg_content_imageconverter_2026.12.24.zip
```

Using the shortcode in an article:

```text
{imageconverter}
```

The shortcode is case-insensitive and ignores surrounding whitespace, so `{ imageconverter }` also works. If the shortcode is the only content in a paragraph, the wrapping `<p>` element is removed automatically. If your editor modifies curly braces, switch to the HTML/code view when inserting the shortcode.

### Multiple Converters on One Page

Add the shortcode more than once:

```text
{imageconverter}

{imageconverter}
```

Each instance keeps its own files, format, brightness, quality, ICO size, and SVG render size. The plugin's CSS and JavaScript are loaded only once per page.

## Using the Converter

1. Drag and drop one or more image files onto the drop zone, or click **Select Image Files**.
2. Choose the output format under **Convert To Format**. The available controls update automatically:
   - **Image Quality** appears for JPG and WebP.
   - **ICO Dimensions** appears for ICO.
   - **SVG Render Size** appears when at least one input file is an SVG.
3. Optionally adjust **Darken / Lighten Image** with the slider or number field. The preview updates immediately; **Reset 0%** returns brightness to 0%.
4. Download the converted file:
   - With one loaded file, click **Convert & Download .FORMAT**.
   - With two or more loaded files, use **Download .FORMAT** on an individual card or **Convert & Download All (.ZIP)** to download all converted files in one archive.

### Output Naming

- The original base name is kept and the output extension is applied (`photo.png` → `photo.tga`).
- Brightness adjustments add a suffix: `photo_lightened_25pct.webp` or `photo_darkened_40pct.jpg`.
- ICO downloads include the icon size: `logo_48px.ico` (or `logo_48px_darkened_20pct.ico`).
- ZIP archives are named `converted_<format>_files.zip`, with the brightness suffix when applicable.
- Duplicate base names in a batch are automatically numbered (`image.png`, `image_2.png`, and so on).

### SVG Render Size

When an SVG is loaded, the **SVG Render Size** selector controls the longest side used for rasterization:

- 256, 512, 1024 (default), 2048, or 4096 pixels
- Original SVG size

Changing the size re-renders loaded SVG items and updates their previews and dimensions. The aspect ratio is preserved. When converting SVG to SVG with no brightness adjustment, the original vector content is kept instead of rasterizing it.

## Plugin Options

In Joomla Administrator, go to **System → Plugins → Image Converter** and open the plugin's options. All options set the initial state for converter instances on new page loads; visitors can still change the format, brightness, quality, ICO size, and SVG render size inside the converter.

| Option | Setting name | Default | Description |
| --- | --- | --- | --- |
| Default Output Format | `default_format` | `tga` | Format selected when the converter loads: `tga`, `png`, `jpg`, `webp`, `bmp`, `ico`, or `svg`. |
| Default SVG Render Size | `default_svg_size` | `1024` | Longest-side pixel size for rasterizing SVG input: `256`, `512`, `1024`, `2048`, `4096`, or `original`. |
| Default Image Quality | `default_quality` | `90` | Quality percentage (10–100) used for JPG and WebP output. |
| Default ICO Dimensions | `default_ico_size` | `32` | Icon size (16, 32, 48, 64, 128, or 256 pixels) used when ICO output is selected. |
| Default Brightness | `default_brightness` | `0` | Initial brightness adjustment (-100 darker to 100 lighter; 0 leaves the image unchanged). |
| Show About Section | `show_about` | `Yes` | Show the explanatory About section above the converter. |

## Customizing Text and Layout

There are three levels of customization, from simplest to most advanced.

### Per-Article Attributes

The shortcode accepts optional attributes for each converter instance:

| Attribute | Example | Description |
| --- | --- | --- |
| `title` | `title="Texture Tools"` | Replaces the converter heading for this instance. |
| `subtitle` | `subtitle="Convert textures for your mod."` | Replaces the line under the heading. |
| `about` | `about="0"` | `1`, `true`, or `yes` shows the About section; `0`, `false`, `no`, or `off` hides it. Other values are ignored. |

```text
{imageconverter title="Texture Tools" subtitle="Convert textures for your mod." about="0"}
```

- Plain text is HTML-escaped automatically, so quotes and angle brackets are safe.
- Use single or double quotes around values that contain spaces.
- Unknown attributes are ignored. If an attribute is repeated, the last value wins.
- Attributes that are not set fall back to the language strings and plugin options.

### Language Overrides

All front-end text uses `PLG_CONTENT_IMAGECONVERTER_*` language keys, including the heading, subtitle, About section, buttons, and messages shown by the converter's JavaScript. To change them without editing plugin files:

1. In Joomla Administrator, go to **System → Site Languages → Overrides** (or **Language → Overrides** in older menus).
2. Select the site language your visitors use, then search for `PLG_CONTENT_IMAGECONVERTER_`.
3. Edit the strings and save.

Joomla stores these in `language/overrides/<tag>.override.ini` (for example `en-US.override.ini`), which survives plugin updates. You can also add lines to that file manually:

```ini
PLG_CONTENT_IMAGECONVERTER_HEADING="Texture Converter"
PLG_CONTENT_IMAGECONVERTER_SUBHEADING="Convert images in your browser."
```

Overrides apply to the language of the active site. Make sure the override file matches the site language (check **System → Site Languages**), because an override in another language file has no effect.

Some strings contain placeholders such as `%s` or `%1$s`. Keep them in translated text, because the converter fills them in at runtime.

### Template Override for Structure

To change the markup itself, copy the layout into your template:

```text
templates/<your-template>/html/plg_content_imageconverter/default.php
```

Edit the copy in your template. Joomla uses it instead of the plugin's `tmpl/default.php`. Keep these items in place, because the JavaScript and styles depend on them:

- The `data-tga-app` attribute on the root `<div class="tga-app">` element, and its `data-tga-messages` attribute.
- The `data-tga="..."` hooks (for example `dropzone`, `file-input`, `download-single`) and the `tga-*` classes.
- The unique IDs built from `$uid`, which keep multiple converters on one page independent.

Template overrides are never removed by plugin updates, so review your copy after updating the plugin, because new fields or hooks may be added to the default layout.

## Privacy and Browser Notes

- Conversion happens entirely in the visitor's browser. Files are read with the File API, drawn to Canvas elements, and exported as local downloads; they are never submitted to the server or stored anywhere.
- The plugin does not use cookies, local storage, analytics, external fonts, or third-party scripts for the converter.
- The only assets requested by the plugin are its own static files from `/media/plg_content_imageconverter/`.
- Actual file size and batch limits depend on the visitor's browser and available device memory.
- WebP encoding support varies by browser and is provided by the browser's Canvas implementation.

## Technical Details

- **Extension:** `plg_content_imageconverter` (plugin type `content`, element `imageconverter`)
- **Namespace:** `N6REJ\Plugin\Content\ImageConverter`
- **Plugin class:** `N6REJ\Plugin\Content\ImageConverter\Extension\ImageConverter`
- **Service provider:** `services/provider.php`
- **Joomla events:** `onContentPrepare` (site rendering and `com_finder.indexer` shortcode stripping)
- **Asset loading:** CSS and JS tags are printed with the first converter instance on a page and versioned with the newest asset modification time. This keeps assets off pages without the shortcode and works with templates that render `<jdoc:include type="styles" />` / `<jdoc:include type="scripts" />` before the component.
- **Asset paths:** `/media/plg_content_imageconverter/css/converter.css` and `/media/plg_content_imageconverter/js/converter.js`
- **JavaScript:** A single IIFE initializes each `[data-tga-app]` root independently using scoped lookups, allowing multiple converters on the same page.
- **Styling:** Converter styles are scoped to `.tga-app` and `.tga-about` classes in `media/css/converter.css`; template overrides can target those classes if needed.

## Packaging and Updates

- The plugin package is built from the repository root using the file list in `imageconverter.xml`.
- `.github/workflows/joomla-packager.yml` packages the extension with `N6REJ/joomla-packager` when a pull request is merged into `main` or when the workflow is run manually. The repository requires the `GH_PAT` secret for checkout and publishing.
- The packager ignores documentation and repository-only files, so the installable ZIP contains only the plugin runtime files listed in the manifest (no `.github`, `README.md`, `CHANGELOG.md`, or `updates.xml`).
- `updates.xml` is the Joomla update feed. The manifest's update server points to `https://raw.githubusercontent.com/N6REJ/plg_content_imageconverter/main/updates.xml`; the feed identifies the plugin as a `content` / `imageconverter` plugin for Joomla 5 and 6 and links to the matching release ZIP.
- `.github/workflows/changelog.yml` appends generated release notes to published GitHub releases, and `.github/workflows/stats-daily-with-chart.yml` tracks release download counts in the `stats/` folder.

## File Structure

Key plugin and repository files (GitHub community templates and per-directory `index.html` placeholders are omitted for brevity):

```text
plg_content_imageconverter/
├── .github/
│   └── workflows/
│       ├── joomla-packager.yml
│       ├── changelog.yml
│       └── stats-daily-with-chart.yml
├── language/
│   └── en-GB/
│       ├── plg_content_imageconverter.ini
│       └── plg_content_imageconverter.sys.ini
├── media/
│   ├── css/converter.css
│   └── js/converter.js
├── services/
│   └── provider.php
├── src/
│   └── Extension/
│       └── ImageConverter.php
├── tmpl/
│   └── default.php
├── script.php
├── CHANGELOG.md
├── LICENSE
├── README.md
├── imageconverter.xml
└── updates.xml
```

## Troubleshooting

- **The shortcode is displayed as text:** Confirm **Image Converter** is enabled under **System → Plugins**, and check that the shortcode is written as `{imageconverter}` (case-insensitive) in the article text.
- **Format-specific options are missing:** Quality controls only show for JPG/WebP, ICO dimensions only show for ICO, and SVG Render Size only shows after an SVG file is loaded.
- **A file is rejected:** The converter accepts PNG, JPG/JPEG, WebP, BMP, TGA, GIF, ICO, and SVG. TGA files must be 24-bit or 32-bit true-color files, either uncompressed or RLE encoded.
- **An SVG fails to load or resize:** Make sure the SVG is valid XML and does not depend on external images, stylesheets, or other resources that the browser cannot load from a local Blob URL.
- **Large batches are slow or fail:** Conversion is performed in the browser; reduce the number or size of files if the device runs low on memory.

## Contributing, Support, and License

- Report bugs and request features through the [issue tracker](https://github.com/N6REJ/plg_content_imageconverter/issues).
- Contribution guidelines are in [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md), with community standards in [`.github/CODE_OF_CONDUCT.md`](.github/CODE_OF_CONDUCT.md).
- Security reporting guidance is in [`.github/SECURITY.md`](.github/SECURITY.md), and support information is in [`.github/SUPPORT.md`](.github/SUPPORT.md).
- Release history is documented in [`CHANGELOG.md`](CHANGELOG.md).

This plugin is free software licensed under the **GNU General Public License version 3 or later** (GPLv3+). See [`LICENSE`](LICENSE) for the full license text.

Copyright (C) 2026 N6REJ.
