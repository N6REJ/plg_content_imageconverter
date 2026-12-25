<?php

/**
 * Image Converter
 *
 * @version     2026.12.25.1
 * @package     Image Converter
 * @author      N6REJ
 * @email       troy@hallhome.us
 * @website     https://www.hallhome.us
 * @copyright Copyright (C) 2026 N6REJ
 * @license     GNU General Public License version 3 or later; see LICENSE
 */

namespace N6REJ\Plugin\Content\ImageConverter\Extension;

\defined('_JEXEC') or die;

use Joomla\CMS\Document\HtmlDocument;
use Joomla\CMS\Event\Content\ContentPrepareEvent;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\CMS\Plugin\PluginHelper;
use Joomla\CMS\Uri\Uri;
use Joomla\Event\SubscriberInterface;

final class ImageConverter extends CMSPlugin implements SubscriberInterface
{
    protected $autoloadLanguage = true;

    /**
     * Matches {imageconverter} and optional title/subtitle/about attributes,
     * and strips a wrapping paragraph when the shortcode is the only content
     * inside it.
     *
     * @var    string
     * @since  2026.12.24
     */
    private const SHORTCODE = '#<p\b[^>]*>\s*\{\s*imageconverter(?P<wrappedAttrs>(?:\s+[^{}<>]*)?)\s*\}\s*</p>|\{\s*imageconverter(?P<bareAttrs>(?:\s+[^{}<>]*)?)\s*\}#i';

    private const HAS_SHORTCODE = '#\{\s*imageconverter(?:\s+[^{}<>]*)?\s*\}#i';

    private const FORMATS = ['tga', 'png', 'jpg', 'webp', 'bmp', 'ico', 'svg'];

    private const SVG_SIZES = ['256', '512', '1024', '2048', '4096', 'original'];

    private const ICO_SIZES = [16, 32, 48, 64, 128, 256];

    private bool $assetsRendered = false;

    private int $instanceCount = 0;

    public static function getSubscribedEvents(): array
    {
        return ['onContentPrepare' => 'onContentPrepare'];
    }

    public function onContentPrepare(ContentPrepareEvent $event): void
    {
        $article = $event->getItem();

        if (!\is_object($article) || !isset($article->text) || !\is_string($article->text)) {
            return;
        }

        if (!preg_match(self::HAS_SHORTCODE, $article->text)) {
            return;
        }

        // Keep the shortcode out of smart search index results.
        if ($event->getContext() === 'com_finder.indexer') {
            $article->text = (string) preg_replace(self::SHORTCODE, '', $article->text);

            return;
        }

        $app = $this->getApplication();

        if (!$app->isClient('site')) {
            return;
        }

        $document = $app->getDocument();

        if (!$document instanceof HtmlDocument) {
            return;
        }

        $data = [
            'defaultFormat'      => $this->defaultFormat(),
            'defaultSvgSize'     => $this->defaultSvgSize(),
            'defaultQuality'     => $this->defaultQuality(),
            'defaultIcoSize'     => $this->defaultIcoSize(),
            'defaultBrightness'  => $this->defaultBrightness(),
            'showAbout'          => (bool) $this->params->get('show_about', 1),
            'customTitle'        => '',
            'customSubtitle'     => '',
        ];

        $article->text = (string) preg_replace_callback(
            self::SHORTCODE,
            function (array $matches) use ($data): string {
                $this->instanceCount++;

                $attrSource = ($matches['wrappedAttrs'] ?? '') !== ''
                    ? $matches['wrappedAttrs']
                    : ($matches['bareAttrs'] ?? '');

                return $this->renderLayout(
                    array_merge(
                        $data,
                        $this->parseShortcodeAttributes($attrSource),
                        ['instance' => $this->instanceCount]
                    )
                );
            },
            $article->text
        );
    }

    /**
     * The styles/scripts buffers are rendered before the component in some
     * templates, e.g. J51, so WebAssetManager assets registered during
     * onContentPrepare are not included. Print the tags with the first
     * converter instance instead, which also keeps them off pages without a
     * shortcode.
     */
    private function assetTags(): string
    {
        if ($this->assetsRendered) {
            return '';
        }

        $this->assetsRendered = true;

        $version = rawurlencode($this->assetVersion());
        $base    = rtrim(Uri::root(true), '/');

        $css = htmlspecialchars(
            $base . '/media/plg_content_imageconverter/css/converter.css?v=' . $version,
            ENT_QUOTES,
            'UTF-8'
        );
        $js  = htmlspecialchars(
            $base . '/media/plg_content_imageconverter/js/converter.js?v=' . $version,
            ENT_QUOTES,
            'UTF-8'
        );

        return '<link rel="stylesheet" href="' . $css . '" media="all">' . "\n"
            . '<script src="' . $js . '" defer></script>' . "\n";
    }

    /**
     * Joomla serves /media with a long cache lifetime, so stamp the asset URLs
     * with the newest file time to make updates pick up new CSS and JS.
     */
    private function assetVersion(): string
    {
        $version = 0;

        foreach (['css/converter.css', 'js/converter.js'] as $file) {
            $time = @filemtime(JPATH_SITE . '/media/plg_content_imageconverter/' . $file);

            if ($time) {
                $version = max($version, $time);
            }
        }

        return $version ? (string) $version : '1';
    }

    /**
     * Parses the supported per-instance shortcode attributes:
     * title="...", subtitle="..." and about="1|0".
     */
    private function parseShortcodeAttributes(string $attributes): array
    {
        $attributes = trim($attributes);

        if ($attributes === '') {
            return [];
        }

        preg_match_all(
            '/([a-zA-Z][a-zA-Z0-9_-]*)\s*=\s*(?|"([^"]*)"|\'([^\']*)\'|([^\s"\']+))/u',
            $attributes,
            $matches,
            PREG_SET_ORDER
        );

        $values = [];

        foreach ($matches as $match) {
            $name  = strtolower($match[1]);
            $value = html_entity_decode(trim($match[2] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8');

            if (\in_array($name, ['title', 'subtitle', 'about'], true)) {
                $values[$name] = $value;
            }
        }

        $overrides = [];

        if (isset($values['title']) && $values['title'] !== '') {
            $overrides['customTitle'] = $values['title'];
        }

        if (isset($values['subtitle']) && $values['subtitle'] !== '') {
            $overrides['customSubtitle'] = $values['subtitle'];
        }

        if (isset($values['about']) && $values['about'] !== '') {
            $about = filter_var($values['about'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

            if ($about !== null) {
                $overrides['showAbout'] = $about;
            }
        }

        return $overrides;
    }

    private function renderLayout(array $data): string
    {
        $layout = PluginHelper::getLayoutPath('content', 'imageconverter', 'default');

        extract($data, EXTR_SKIP);

        ob_start();
        include $layout;

        return $this->assetTags() . (string) ob_get_clean();
    }

    private function defaultFormat(): string
    {
        $format = strtolower(trim((string) $this->params->get('default_format', 'tga')));

        return \in_array($format, self::FORMATS, true) ? $format : 'tga';
    }

    private function defaultSvgSize(): string
    {
        $size = trim((string) $this->params->get('default_svg_size', '1024'));

        return \in_array($size, self::SVG_SIZES, true) ? $size : '1024';
    }

    private function defaultQuality(): int
    {
        $quality = (int) $this->params->get('default_quality', 90);

        if ($quality < 10 || $quality > 100) {
            return 90;
        }

        return $quality;
    }

    private function defaultIcoSize(): int
    {
        $size = (int) $this->params->get('default_ico_size', 32);

        return \in_array($size, self::ICO_SIZES, true) ? $size : 32;
    }

    private function defaultBrightness(): int
    {
        $brightness = (int) $this->params->get('default_brightness', 0);

        return max(-100, min(100, $brightness));
    }
}
