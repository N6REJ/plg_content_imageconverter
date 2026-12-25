<?php

/**
 * Image Converter default layout.
 *
 * @package     Image Converter
 * @subpackage  plg_content_imageconverter
 *
 * @var   int     $instance
 * @var   string  $defaultFormat
 * @var   string  $defaultSvgSize
 * @var   int     $defaultQuality
 * @var   int     $defaultIcoSize
 * @var   int     $defaultBrightness
 * @var   bool    $showAbout
 */

\defined('_JEXEC') or die;

$uid = 'tga-' . (int) $instance;

$formatOptions = [
    'tga'  => 'TGA (32-bit Targa)',
    'png'  => 'PNG (Lossless + Alpha)',
    'jpg'  => 'JPG (Compressed)',
    'webp' => 'WebP (Modern Web)',
    'bmp'  => 'BMP (24-bit Bitmap)',
    'ico'  => 'ICO (Windows Icon)',
    'svg'  => 'SVG (Scalable Vector)',
];

$svgSizeOptions = [
    '256'      => '256 px',
    '512'      => '512 px',
    '1024'     => '1024 px (Default)',
    '2048'     => '2048 px',
    '4096'     => '4096 px',
    'original' => 'Original SVG size',
];

$icoSizeOptions = [
    16  => '16 &times; 16 px (Favicon)',
    32  => '32 &times; 32 px (Standard)',
    48  => '48 &times; 48 px (Desktop)',
    64  => '64 &times; 64 px (Large)',
    128 => '128 &times; 128 px (Extra Large)',
    256 => '256 &times; 256 px (High-DPI)',
];

$qualityGroupClass = \in_array($defaultFormat, ['jpg', 'webp'], true) ? 'tga-field-group' : 'tga-field-group tga-hidden';
$icoGroupClass     = $defaultFormat === 'ico' ? 'tga-field-group' : 'tga-field-group tga-hidden';
?>
<div class="tga-app" data-tga-app>
<?php if ($showAbout) : ?>
    <section class="tga-about">
        <h3>About This Free Browser-Based Image Converter</h3>
        <p>This tool converts images directly inside your web browser using HTML5 Canvas technology. Because your files never leave your computer or upload to a remote server, conversion is instantaneous and completely private.</p>
        <ul>
            <li><strong>Game Modding &amp; 3D Textures:</strong> Convert PNG textures to 32-bit uncompressed BGRA Targa (.tga) with full alpha transparency, or decode existing .tga files back to PNG and WebP.</li>
            <li><strong>Favicons &amp; App Icons:</strong> Generate crisp Windows .ico files in standard sizes from 16&times;16 up to 256&times;256 pixels.</li>
            <li><strong>Batch Processing:</strong> Drop dozens of images at once, fine-tune brightness or compression quality, and download everything bundled in a single .zip archive.</li>
        </ul>
    </section>
<?php endif; ?>
    <div class="tga-header">
        <h2>Universal Image Converter</h2>
        <p>Convert between PNG, JPG, WebP, BMP, ICO, TGA, and SVG locally in your browser.</p>
    </div>
    <div class="tga-dropzone" data-tga="dropzone">
        <p class="tga-dropzone-title">Drag &amp; drop your image files here</p>
        <p class="tga-dropzone-sub">Supports PNG, JPG, WebP, BMP, TGA, GIF, ICO, SVG &bull; 100% private</p>
        <label class="tga-file-btn" data-tga="browse-btn" for="<?php echo $uid; ?>-file">Select Image Files</label>
        <input class="tga-file-input" id="<?php echo $uid; ?>-file" data-tga="file-input" type="file" accept=".png,.jpg,.jpeg,.webp,.bmp,.tga,.gif,.ico,.svg,image/*" multiple>
    </div>
    <div class="tga-workspace tga-hidden" data-tga="workspace">
        <div class="tga-controls">
            <div class="tga-options-grid">
                <div class="tga-field-group">
                    <label for="<?php echo $uid; ?>-format">Convert To Format</label>
                    <select class="tga-select" id="<?php echo $uid; ?>-format" data-tga="format">
<?php foreach ($formatOptions as $value => $label) : ?>
                        <option value="<?php echo $value; ?>"<?php echo $defaultFormat === $value ? ' selected' : ''; ?>><?php echo $label; ?></option>
<?php endforeach; ?>
                    </select>
                </div>
                <div class="<?php echo $qualityGroupClass; ?>" data-tga="quality-group">
                    <div class="tga-quality-header">
                        <label for="<?php echo $uid; ?>-quality">Image Quality</label>
                        <span class="tga-quality-value" data-tga="quality-value"><?php echo (int) $defaultQuality; ?>%</span>
                    </div>
                    <input class="tga-quality-range" id="<?php echo $uid; ?>-quality" data-tga="quality-range" type="range" min="10" max="100" value="<?php echo (int) $defaultQuality; ?>">
                    <div class="tga-scale-labels"><span>10% (Smaller)</span><span>90%</span><span>100% (Best)</span></div>
                </div>
                <div class="<?php echo $icoGroupClass; ?>" data-tga="ico-group">
                    <label for="<?php echo $uid; ?>-ico-size">ICO Dimensions</label>
                    <select class="tga-select" id="<?php echo $uid; ?>-ico-size" data-tga="ico-size">
<?php foreach ($icoSizeOptions as $value => $label) : ?>
                        <option value="<?php echo $value; ?>"<?php echo $defaultIcoSize === $value ? ' selected' : ''; ?>><?php echo $label; ?></option>
<?php endforeach; ?>
                    </select>
                </div>
                <div class="tga-field-group tga-hidden" data-tga="svg-group">
                    <label for="<?php echo $uid; ?>-svg-size" title="Longest side in pixels when rasterizing SVG files">SVG Render Size</label>
                    <select class="tga-select" id="<?php echo $uid; ?>-svg-size" data-tga="svg-size">
<?php foreach ($svgSizeOptions as $value => $label) : ?>
                        <option value="<?php echo $value; ?>"<?php echo (string) $value === $defaultSvgSize ? ' selected' : ''; ?>><?php echo $label; ?></option>
<?php endforeach; ?>
                    </select>
                </div>
            </div>
            <div class="tga-control-top">
                <label for="<?php echo $uid; ?>-brightness">Darken / Lighten Image</label>
                <div class="tga-num-wrap">
                    <input id="<?php echo $uid; ?>-brightness-number" data-tga="brightness-number" type="number" min="-100" max="100" value="<?php echo (int) $defaultBrightness; ?>" aria-label="Brightness percentage">
                    <span>%</span>
                </div>
            </div>
            <input class="tga-brightness-range" id="<?php echo $uid; ?>-brightness" data-tga="brightness-range" type="range" min="-100" max="100" value="<?php echo (int) $defaultBrightness; ?>">
            <div class="tga-scale-labels"><span>-100% (Darker)</span><span>0% (Original)</span><span>+100% (Lighter)</span></div>
        </div>
        <div class="tga-hidden" data-tga="single-preview">
            <div class="tga-preview-header">Live Preview <span data-tga="single-meta"></span></div>
            <div class="tga-single-box tga-checker"><canvas data-tga="single-canvas"></canvas></div>
        </div>
        <div class="tga-hidden" data-tga="batch-preview">
            <div class="tga-preview-header">
                <span>Selected Files (<span data-tga="batch-count">0</span>)</span>
                <button class="tga-btn-clear tga-btn-compact" type="button" data-tga-action="clear-all">Clear All</button>
            </div>
            <div class="tga-grid" data-tga="batch-grid"></div>
        </div>
        <div class="tga-footer-bar">
            <div class="tga-footer-actions">
                <button class="tga-btn-secondary" type="button" data-tga-action="reset-brightness">Reset 0%</button>
                <button class="tga-btn-clear" type="button" data-tga-action="clear-all">Clear All</button>
            </div>
            <div class="tga-footer-actions">
                <button class="tga-btn-submit tga-hidden" type="button" data-tga="download-single">Convert &amp; Download</button>
                <button class="tga-btn-submit tga-hidden" type="button" data-tga="download-zip">Convert &amp; Download All (.ZIP)</button>
            </div>
        </div>
    </div>
</div>
