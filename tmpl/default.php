<?php

/**
 * Image Converter default layout.
 *
 * @package     Image Converter
 * @subpackage  plg_content_imageconverter
 * @author      N6REJ
 * @copyright   Copyright (C) 2026 N6REJ
 * @license     GNU General Public License version 3 or later; see LICENSE
 *
 * @var   int     $instance
 * @var   string  $defaultFormat
 * @var   string  $defaultSvgSize
 * @var   int     $defaultQuality
 * @var   int     $defaultIcoSize
 * @var   int     $defaultBrightness
 * @var   bool    $showAbout
 * @var   string  $customTitle
 * @var   string  $customSubtitle
 */

\defined('_JEXEC') or die;

$uid = 'tga-' . (int) $instance;

$esc  = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
$txt  = static fn (string $key): string => $esc(\Joomla\CMS\Language\Text::_($key));
$text = static fn (string $key, ...$args): string => $esc(\Joomla\CMS\Language\Text::sprintf($key, ...$args));

$heading    = $customTitle !== '' ? $customTitle : \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_HEADING');
$subheading = $customSubtitle !== '' ? $customSubtitle : \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_SUBHEADING');

$formatOptions = [
    'tga'  => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_TGA',
    'png'  => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_PNG',
    'jpg'  => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_JPG',
    'webp' => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_WEBP',
    'bmp'  => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_BMP',
    'ico'  => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_ICO',
    'svg'  => 'PLG_CONTENT_IMAGECONVERTER_FORMAT_SVG',
];

$svgSizeOptions = [
    '256'      => 'PLG_CONTENT_IMAGECONVERTER_SVG_SIZE_256',
    '512'      => 'PLG_CONTENT_IMAGECONVERTER_SVG_SIZE_512',
    '1024'     => 'PLG_CONTENT_IMAGECONVERTER_SVG_SIZE_1024',
    '2048'     => 'PLG_CONTENT_IMAGECONVERTER_SVG_SIZE_2048',
    '4096'     => 'PLG_CONTENT_IMAGECONVERTER_SVG_SIZE_4096',
    'original' => 'PLG_CONTENT_IMAGECONVERTER_SVG_SIZE_ORIGINAL',
];

$icoSizeOptions = [
    16  => 'PLG_CONTENT_IMAGECONVERTER_ICO_SIZE_16',
    32  => 'PLG_CONTENT_IMAGECONVERTER_ICO_SIZE_32',
    48  => 'PLG_CONTENT_IMAGECONVERTER_ICO_SIZE_48',
    64  => 'PLG_CONTENT_IMAGECONVERTER_ICO_SIZE_64',
    128 => 'PLG_CONTENT_IMAGECONVERTER_ICO_SIZE_128',
    256 => 'PLG_CONTENT_IMAGECONVERTER_ICO_SIZE_256',
];

$jsMessages = [
    'selectValid'        => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_SELECT_VALID'),
    'readError'          => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_READ_ERROR'),
    'resizeError'        => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_RESIZE_ERROR'),
    'tgaUnsupported'     => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_TGA_UNSUPPORTED'),
    'imageTooLarge'      => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_IMAGE_TOO_LARGE'),
    'encodeFailed'       => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_ENCODE_FAILED'),
    'webpFallback'       => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_WEBP_FALLBACK'),
    'downloadError'      => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_DOWNLOAD_ERROR'),
    'zipError'           => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_ZIP_ERROR'),
    'svgRenderFailed'    => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_SVG_RENDER_FAILED'),
    'svgRasterizeFailed' => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_SVG_RASTERIZE_FAILED'),
    'fileReadFailed'     => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_FILE_READ_FAILED'),
    'removeTitle'        => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_BUTTON_REMOVE'),
    'downloadSingle'     => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_BUTTON_DOWNLOAD_SINGLE'),
    'downloadItem'       => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_BUTTON_DOWNLOAD_ITEM'),
    'buildingZip'        => \Joomla\CMS\Language\Text::_('PLG_CONTENT_IMAGECONVERTER_MSG_BUILDING_ZIP'),
];

$jsMessagesJson = json_encode(
    $jsMessages,
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT
);

$qualityGroupClass = \in_array($defaultFormat, ['jpg', 'webp'], true) ? 'tga-field-group' : 'tga-field-group tga-hidden';
$icoGroupClass     = $defaultFormat === 'ico' ? 'tga-field-group' : 'tga-field-group tga-hidden';
?>
<div class="tga-app" data-tga-app data-tga-messages="<?php echo $esc((string) $jsMessagesJson); ?>">
<?php if ($showAbout) : ?>
    <section class="tga-about">
        <h3><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_TITLE'); ?></h3>
        <p><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_TEXT'); ?></p>
        <ul>
            <li><strong><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_GAME_TITLE'); ?>:</strong> <?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_GAME_TEXT'); ?></li>
            <li><strong><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_ICONS_TITLE'); ?>:</strong> <?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_ICONS_TEXT'); ?></li>
            <li><strong><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_BATCH_TITLE'); ?>:</strong> <?php echo $txt('PLG_CONTENT_IMAGECONVERTER_ABOUT_BATCH_TEXT'); ?></li>
        </ul>
    </section>
<?php endif; ?>
    <div class="tga-header">
        <h2><?php echo $esc($heading); ?></h2>
        <p><?php echo $esc($subheading); ?></p>
    </div>
    <div class="tga-dropzone" data-tga="dropzone">
        <p class="tga-dropzone-title"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_DROPZONE_TITLE'); ?></p>
        <p class="tga-dropzone-sub"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_DROPZONE_SUB'); ?></p>
        <label class="tga-file-btn" data-tga="browse-btn" for="<?php echo $uid; ?>-file"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BUTTON_SELECT'); ?></label>
        <input class="tga-file-input" id="<?php echo $uid; ?>-file" data-tga="file-input" type="file" accept=".png,.jpg,.jpeg,.webp,.bmp,.tga,.gif,.ico,.svg,image/*" multiple>
    </div>
    <div class="tga-workspace tga-hidden" data-tga="workspace">
        <div class="tga-controls">
            <div class="tga-options-grid">
                <div class="tga-field-group">
                    <label for="<?php echo $uid; ?>-format"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_LABEL_FORMAT'); ?></label>
                    <select class="tga-select" id="<?php echo $uid; ?>-format" data-tga="format">
<?php foreach ($formatOptions as $value => $labelKey) : ?>
                        <option value="<?php echo $value; ?>"<?php echo $defaultFormat === $value ? ' selected' : ''; ?>><?php echo $txt($labelKey); ?></option>
<?php endforeach; ?>
                    </select>
                </div>
                <div class="<?php echo $qualityGroupClass; ?>" data-tga="quality-group">
                    <div class="tga-quality-header">
                        <label for="<?php echo $uid; ?>-quality"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_LABEL_QUALITY'); ?></label>
                        <span class="tga-quality-value" data-tga="quality-value"><?php echo (int) $defaultQuality; ?>%</span>
                    </div>
                    <input class="tga-quality-range" id="<?php echo $uid; ?>-quality" data-tga="quality-range" type="range" min="10" max="100" value="<?php echo (int) $defaultQuality; ?>">
                    <div class="tga-scale-labels">
                        <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_QUALITY_SCALE_LOW'); ?></span>
                        <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_QUALITY_SCALE_MID'); ?></span>
                        <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_QUALITY_SCALE_HIGH'); ?></span>
                    </div>
                </div>
                <div class="<?php echo $icoGroupClass; ?>" data-tga="ico-group">
                    <label for="<?php echo $uid; ?>-ico-size"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_LABEL_ICO_SIZE'); ?></label>
                    <select class="tga-select" id="<?php echo $uid; ?>-ico-size" data-tga="ico-size">
<?php foreach ($icoSizeOptions as $value => $labelKey) : ?>
                        <option value="<?php echo $value; ?>"<?php echo $defaultIcoSize === $value ? ' selected' : ''; ?>><?php echo $txt($labelKey); ?></option>
<?php endforeach; ?>
                    </select>
                </div>
                <div class="tga-field-group tga-hidden" data-tga="svg-group">
                    <label for="<?php echo $uid; ?>-svg-size" title="<?php echo $txt('PLG_CONTENT_IMAGECONVERTER_LABEL_SVG_SIZE_HELP'); ?>"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_LABEL_SVG_SIZE'); ?></label>
                    <select class="tga-select" id="<?php echo $uid; ?>-svg-size" data-tga="svg-size">
<?php foreach ($svgSizeOptions as $value => $labelKey) : ?>
                        <option value="<?php echo $value; ?>"<?php echo (string) $value === $defaultSvgSize ? ' selected' : ''; ?>><?php echo $txt($labelKey); ?></option>
<?php endforeach; ?>
                    </select>
                </div>
            </div>
            <div class="tga-control-top">
                <label for="<?php echo $uid; ?>-brightness"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_LABEL_BRIGHTNESS'); ?></label>
                <div class="tga-num-wrap">
                    <input id="<?php echo $uid; ?>-brightness-number" data-tga="brightness-number" type="number" min="-100" max="100" value="<?php echo (int) $defaultBrightness; ?>" aria-label="<?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BRIGHTNESS_ARIA'); ?>">
                    <span>%</span>
                </div>
            </div>
            <input class="tga-brightness-range" id="<?php echo $uid; ?>-brightness" data-tga="brightness-range" type="range" min="-100" max="100" value="<?php echo (int) $defaultBrightness; ?>">
            <div class="tga-scale-labels">
                <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BRIGHTNESS_SCALE_LOW'); ?></span>
                <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BRIGHTNESS_SCALE_MID'); ?></span>
                <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BRIGHTNESS_SCALE_HIGH'); ?></span>
            </div>
        </div>
        <div class="tga-hidden" data-tga="single-preview">
            <div class="tga-preview-header"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_PREVIEW_LIVE'); ?> <span data-tga="single-meta"></span></div>
            <div class="tga-single-box tga-checker"><canvas data-tga="single-canvas"></canvas></div>
        </div>
        <div class="tga-hidden" data-tga="batch-preview">
            <div class="tga-preview-header">
                <span><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BATCH_SELECTED'); ?> (<span data-tga="batch-count">0</span>)</span>
                <button class="tga-btn-clear tga-btn-compact" type="button" data-tga-action="clear-all"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BUTTON_CLEAR_ALL'); ?></button>
            </div>
            <div class="tga-grid" data-tga="batch-grid"></div>
        </div>
        <div class="tga-footer-bar">
            <div class="tga-footer-actions">
                <button class="tga-btn-secondary" type="button" data-tga-action="reset-brightness"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BUTTON_RESET_BRIGHTNESS'); ?></button>
                <button class="tga-btn-clear" type="button" data-tga-action="clear-all"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BUTTON_CLEAR_ALL'); ?></button>
            </div>
            <div class="tga-footer-actions">
                <button class="tga-btn-submit tga-hidden" type="button" data-tga="download-single"><?php echo $text('PLG_CONTENT_IMAGECONVERTER_BUTTON_DOWNLOAD_SINGLE', strtoupper($defaultFormat)); ?></button>
                <button class="tga-btn-submit tga-hidden" type="button" data-tga="download-zip"><?php echo $txt('PLG_CONTENT_IMAGECONVERTER_BUTTON_DOWNLOAD_ZIP'); ?></button>
            </div>
        </div>
    </div>
</div>
