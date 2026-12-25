# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project uses calendar versioning in the manifest's `YYYY.MM.DD` format.

## [2026.12.24] - 2026-12-24

### Added

* Initial Joomla content plugin release (`plg_content_imageconverter`).
* `{imageconverter}` shortcode renders the browser-based image converter in articles.
* Supports PNG, JPG, WebP, BMP, TGA, GIF, SVG and ICO input, and TGA, PNG, JPG, WebP, BMP, ICO and SVG output.
* SVG rasterization with configurable render size (1024 px default) and vector-preserving SVG-to-SVG conversion when no brightness change is applied.
* Brightness adjustment, image quality control, batch previews and ZIP download.
* Plugin options for default output format, SVG render size, quality, ICO size, brightness and the About section.
* Automatic update feed via `updates.xml` and GitHub release packaging.
