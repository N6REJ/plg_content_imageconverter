(function () {
  'use strict';

  /**
   * Initializes one converter instance inside its own root element.
   * Every lookup is scoped to the root so several shortcodes can coexist.
   */
  function initConverter(root) {
    if (!root || root.dataset.tgaInitialized === '1') return;

    const q = (name) => root.querySelector('[data-tga="' + name + '"]');
    const dropZone = q('dropzone');
    const browseTriggerBtn = q('browse-btn');
    const pngInput = q('file-input');
    const workspaceSection = q('workspace');
    const brightnessRange = q('brightness-range');
    const brightnessNumber = q('brightness-number');

    const outputFormatSelect = q('format');
    const qualityControlGroup = q('quality-group');
    const qualityRange = q('quality-range');
    const qualityValueLabel = q('quality-value');
    const icoSizeControlGroup = q('ico-group');
    const icoSizeSelect = q('ico-size');
    const svgSizeControlGroup = q('svg-group');
    const svgRenderSizeSelect = q('svg-size');

    const singlePreviewContainer = q('single-preview');
    const singleCanvas = q('single-canvas');
    const singleFileMeta = q('single-meta');
    const batchPreviewContainer = q('batch-preview');
    const batchGrid = q('batch-grid');
    const batchCount = q('batch-count');
    const downloadSingleBtn = q('download-single');
    const downloadZipBtn = q('download-zip');

    if (
      !dropZone || !pngInput || !outputFormatSelect || !workspaceSection ||
      !brightnessRange || !brightnessNumber || !qualityControlGroup ||
      !qualityRange || !qualityValueLabel || !icoSizeControlGroup ||
      !icoSizeSelect || !singlePreviewContainer || !singleCanvas ||
      !singleFileMeta || !batchPreviewContainer || !batchGrid || !batchCount ||
      !downloadSingleBtn || !downloadZipBtn
    ) {
      return;
    }

    root.dataset.tgaInitialized = '1';

    const singleCtx = singleCanvas.getContext('2d');
    const DEFAULT_SVG_RENDER_SIZE = 1024;
    const MAX_IMAGE_DIMENSION = 8192;
    const MAX_IMAGE_PIXELS = 16000000;

    function validateImageDimensions(width, height) {
      const totalPixels = width * height;
      if (!(width > 0 && height > 0) ||
          width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION ||
          totalPixels > MAX_IMAGE_PIXELS) {
        const mp = (totalPixels / 1000000).toFixed(1);
        const maxMp = MAX_IMAGE_PIXELS / 1000000;
        throw new Error(getMessage('imageTooLarge', width + 'x' + height, mp, MAX_IMAGE_DIMENSION, maxMp));
      }
    }

    const fallbackMessages = {
      selectValid: 'Please select valid image files (PNG, JPG, WebP, BMP, TGA, GIF, ICO, SVG).',
      readError: 'Could not read %1$s: %2$s',
      resizeError: 'Could not resize %1$s: %2$s',
      tgaUnsupported: 'Unsupported TGA format (supports 24/32-bit uncompressed or RLE).',
      imageTooLarge: 'Image %1$s (%2$s MP) exceeds the limit of %3$s px per side and %4$s MP total.',
      encodeFailed: 'Could not encode image as %1$s.',
      webpFallback: 'WebP encoding is not available in this browser; saving as PNG instead.',
      downloadError: 'Could not convert %1$s: %2$s',
      zipError: 'Could not build ZIP archive: %1$s',
      svgRenderFailed: 'The SVG could not be rendered by the browser.',
      svgRasterizeFailed: 'SVG content could not be rasterized (it may reference external files).',
      fileReadFailed: 'Could not read file.',
      removeTitle: 'Remove',
      downloadSingle: 'Convert & Download .%1$s',
      downloadItem: 'Download .%1$s',
      buildingZip: 'Building ZIP (%1$s files)...'
    };

    let messages = fallbackMessages;

    try {
      const parsedMessages = JSON.parse(root.dataset.tgaMessages || '{}');
      if (parsedMessages && typeof parsedMessages === 'object') {
        messages = Object.assign({}, fallbackMessages);
        Object.keys(parsedMessages).forEach(function(key) {
          if (typeof parsedMessages[key] === 'string' && parsedMessages[key] !== '') {
            messages[key] = parsedMessages[key];
          }
        });
      }
    } catch (err) {
      messages = fallbackMessages;
    }

    function formatMessage(template, args) {
      let sequential = 0;

      return String(template).replace(/%(\d+\$)?s/g, function(match, numbered) {
        if (numbered) {
          const index = parseInt(numbered, 10) - 1;
          return args[index] !== undefined ? String(args[index]) : match;
        }

        const index = sequential++;
        return args[index] !== undefined ? String(args[index]) : match;
      });
    }

    function getMessage(key, ...args) {
      const template = messages[key] || fallbackMessages[key] || key;
      return formatMessage(template, args);
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, function(character) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[character];
      });
    }

    let loadedItems = [];
    let loadRequestId = 0;
    let webpFallbackWarned = false;
    const pendingFileLoads = new Set();

    function createAbortError() {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      return err;
    }

    function cancelPendingFileLoads() {
      pendingFileLoads.forEach(cancel => cancel());
      pendingFileLoads.clear();
    }

    if (svgRenderSizeSelect) {
      svgRenderSizeSelect.addEventListener('change', function () {
        rerenderSvgItems();
      });
    }

    function syncFormatUI() {
      const fmt = outputFormatSelect.value;
      if (fmt === 'jpg' || fmt === 'webp') {
        qualityControlGroup.classList.remove('tga-hidden');
      } else {
        qualityControlGroup.classList.add('tga-hidden');
      }

      if (fmt === 'ico') {
        icoSizeControlGroup.classList.remove('tga-hidden');
      } else {
        icoSizeControlGroup.classList.add('tga-hidden');
      }

      if (svgSizeControlGroup) {
        const hasSvgInput = loadedItems.some(item => item.isSvg);
        svgSizeControlGroup.classList.toggle('tga-hidden', !hasSvgInput);
      }

      const extLabel = fmt.toUpperCase();
      downloadSingleBtn.textContent = getMessage('downloadSingle', extLabel);
      updateBatchLabels(fmt);
    }

    function updateBatchLabels(fmt) {
      const cards = batchGrid.querySelectorAll('.tga-item-card');
      cards.forEach((card, idx) => {
        const item = loadedItems.at(idx);
        if (!item) return;
        const nameEl = card.querySelector('.tga-item-name');
        const btnEl = card.querySelector('.tga-btn-sm');
        if (nameEl) {
          nameEl.title = item.baseName + '.' + fmt;
          nameEl.textContent = item.baseName + '.' + fmt;
        }
        if (btnEl) {
          btnEl.textContent = getMessage('downloadItem', fmt.toUpperCase());
        }
      });
    }

    outputFormatSelect.addEventListener('change', syncFormatUI);

    qualityRange.addEventListener('input', function() {
      qualityValueLabel.textContent = this.value + '%';
    });

    function resetAllFiles() {
      loadRequestId++;
      cancelPendingFileLoads();
      loadedItems = [];
      pngInput.value = '';
      brightnessRange.value = 0;
      brightnessNumber.value = 0;
      renderWorkspace();
    }

    root.addEventListener('click', function (e) {
      const target = e.target;
      if (!target) return;
      const actionButton = target.closest ? target.closest('[data-tga-action]') : null;
      const action = actionButton ? actionButton.getAttribute('data-tga-action') : '';

      if (action === 'clear-all') {
        e.preventDefault();
        resetAllFiles();
      } else if (action === 'reset-brightness') {
        e.preventDefault();
        brightnessRange.value = 0;
        brightnessNumber.value = 0;
        applyInstantPreviewFilter();
      }
    });


    [brightnessRange, qualityRange].forEach(slider => {
      ['mousedown', 'pointerdown', 'touchstart', 'mousemove', 'pointermove', 'touchmove'].forEach(evt => {
        slider.addEventListener(evt, function(e) {
          e.stopPropagation();
        }, { passive: true });
      });
    });

    if (browseTriggerBtn) {
      browseTriggerBtn.addEventListener('click', function(e) {
        e.stopPropagation();
      });
    }

    dropZone.addEventListener('click', function(e) {
      if (e.target === dropZone || e.target.tagName === 'P') {
        pngInput.click();
      }
    });

    ['dragenter', 'dragover'].forEach(evt => {
      dropZone.addEventListener(evt, e => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach(evt => {
      dropZone.addEventListener(evt, e => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');
      });
    });

    dropZone.addEventListener('drop', e => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        processFileList(e.dataTransfer.files);
      }
    });

    pngInput.addEventListener('change', e => {
      if (e.target.files && e.target.files.length) {
        processFileList(e.target.files);
      }
    });

    function decodeTGAToCanvas(arrayBuffer) {
      const view = new DataView(arrayBuffer);
      const idLen = view.getUint8(0);
      const imageType = view.getUint8(2);
      const width = view.getUint16(12, true);
      const height = view.getUint16(14, true);
      const bpp = view.getUint8(16);
      const descriptor = view.getUint8(17);
      const topToBottom = (descriptor & 0x20) !== 0;
      const rightToLeft = (descriptor & 0x10) !== 0;
      const bytesPerPixel = bpp / 8;

      if ((imageType !== 2 && imageType !== 10) || (bpp !== 24 && bpp !== 32)) {
        throw new Error(getMessage('tgaUnsupported'));
      }

      validateImageDimensions(width, height);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.createImageData(width, height);
      const dst = imgData.data;
      const srcBytes = new Uint8Array(arrayBuffer, 18 + idLen);

      let srcIdx = 0;
      let pixelIdx = 0;
      const totalPixels = width * height;

      function writePixel(pIndex, b, g, r, a) {
        const col = pIndex % width;
        const x = rightToLeft ? (width - 1 - col) : col;
        const row = Math.floor(pIndex / width);
        const y = topToBottom ? row : (height - 1 - row);
        const dstPos = (y * width + x) * 4;
        dst.set([r, g, b, a], dstPos);
      }

      if (imageType === 2) {
        while (pixelIdx < totalPixels) {
          const b = srcBytes.at(srcIdx++);
          const g = srcBytes.at(srcIdx++);
          const r = srcBytes.at(srcIdx++);
          const a = bytesPerPixel === 4 ? srcBytes.at(srcIdx++) : 255;
          writePixel(pixelIdx++, b, g, r, a);
        }
      } else {
        while (pixelIdx < totalPixels) {
          const header = srcBytes.at(srcIdx++);
          const count = (header & 0x7F) + 1;
          if (header & 0x80) {
            const b = srcBytes.at(srcIdx++);
            const g = srcBytes.at(srcIdx++);
            const r = srcBytes.at(srcIdx++);
            const a = bytesPerPixel === 4 ? srcBytes.at(srcIdx++) : 255;
            for (let k = 0; k < count; k++) {
              writePixel(pixelIdx++, b, g, r, a);
            }
          } else {
            for (let k = 0; k < count; k++) {
              const b = srcBytes.at(srcIdx++);
              const g = srcBytes.at(srcIdx++);
              const r = srcBytes.at(srcIdx++);
              const a = bytesPerPixel === 4 ? srcBytes.at(srcIdx++) : 255;
              writePixel(pixelIdx++, b, g, r, a);
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      return { canvas, origData: imgData };
    }

    function parseSvgLength(value) {
      if (value === null || value === undefined) return null;
      const str = String(value).trim();
      if (!str) return null;
      const match = str.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)$/i);
      if (!match) return null;
      const num = parseFloat(match[1]);
      if (!Number.isFinite(num) || num <= 0) return null;
      const unit = (match[2] || 'px').toLowerCase();
      if (unit === '%') return null;
      const scales = { px: 1, pt: 96 / 72, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };
      if (!(unit in scales)) return null;
      return num * scales[unit];
    }

    function getSvgStyleLength(style, property) {
      if (!style) return null;
      const re = new RegExp('(?:^|;)\\s*' + property + '\\s*:\\s*([^;]+)', 'i');
      const match = style.match(re);
      return match ? parseSvgLength(match[1]) : null;
    }

    function getSvgDimensions(svgText) {
      let width = null;
      let height = null;
      let viewWidth = null;
      let viewHeight = null;

      try {
        const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
        if (!doc.querySelector('parsererror')) {
          const root = doc.documentElement;
          if (root && root.localName.toLowerCase() === 'svg') {
            const style = root.getAttribute('style') || '';
            width = parseSvgLength(root.getAttribute('width')) || getSvgStyleLength(style, 'width');
            height = parseSvgLength(root.getAttribute('height')) || getSvgStyleLength(style, 'height');
            const viewBox = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
            if (viewBox.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0) {
              viewWidth = viewBox[2];
              viewHeight = viewBox[3];
            }
          }
        }
      } catch (err) {
        // Fall back to defaults below if the SVG cannot be parsed.
      }

      if (width && height) return { width, height };
      if (width && viewWidth && viewHeight) return { width, height: width * viewHeight / viewWidth };
      if (height && viewWidth && viewHeight) return { width: height * viewWidth / viewHeight, height };
      if (viewWidth && viewHeight) return { width: viewWidth, height: viewHeight };
      if (width) return { width, height: width };
      if (height) return { width: height, height };
      return { width: 300, height: 150 };
    }

    function ensureSvgNamespace(svgText) {
      if (/<svg\b[^>]*\bxmlns\s*=/i.test(svgText)) return svgText;
      return svgText.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    function readFileText(file, signal) {
      if (signal && signal.aborted) return Promise.reject(createAbortError());
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        const onAbort = () => {
          reader.onload = null;
          reader.onerror = null;
          if (reader.readyState === FileReader.LOADING) reader.abort();
          reject(createAbortError());
        };
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
        reader.onload = () => {
          if (signal) signal.removeEventListener('abort', onAbort);
          resolve(String(reader.result));
        };
        reader.onerror = () => {
          if (signal) signal.removeEventListener('abort', onAbort);
          reject(reader.error || new Error(getMessage('fileReadFailed')));
        };
        reader.readAsText(file);
      });
    }

    function loadHtmlImage(src, signal) {
      if (signal && signal.aborted) return Promise.reject(createAbortError());
      return new Promise((resolve, reject) => {
        const img = new Image();
        const onAbort = () => {
          img.onload = null;
          img.onerror = null;
          img.src = '';
          reject(createAbortError());
        };
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
        img.onload = () => {
          if (signal) signal.removeEventListener('abort', onAbort);
          resolve(img);
        };
        img.onerror = () => {
          if (signal) signal.removeEventListener('abort', onAbort);
          reject(new Error(getMessage('svgRenderFailed')));
        };
        img.src = src;
      });
    }

    function getSvgRenderTarget() {
      if (!svgRenderSizeSelect) return DEFAULT_SVG_RENDER_SIZE;
      if (svgRenderSizeSelect.value === 'original') return null;
      const parsed = parseInt(svgRenderSizeSelect.value, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SVG_RENDER_SIZE;
    }

    function getSvgRasterDimensions(svgText, targetSize) {
      const dims = getSvgDimensions(svgText);
      let width = dims.width;
      let height = dims.height;

      if (targetSize) {
        const scale = targetSize / Math.max(width, height);
        width *= scale;
        height *= scale;
      }

      width = Math.max(1, Math.round(width));
      height = Math.max(1, Math.round(height));

      // Avoid allocating enormous canvases for unusual SVGs while keeping aspect ratio.
      const fitScale = Math.min(
        1,
        MAX_IMAGE_DIMENSION / Math.max(width, height),
        Math.sqrt(MAX_IMAGE_PIXELS / (width * height))
      );
      if (fitScale < 1) {
        width = Math.max(1, Math.round(width * fitScale));
        height = Math.max(1, Math.round(height * fitScale));
      }

      return { width, height };
    }

    async function rasterizeSvg(svgText, targetSize, signal, isCanceled) {
      const canceled = () => (signal && signal.aborted) || (isCanceled && isCanceled());
      if (canceled()) throw createAbortError();

      const { width, height } = getSvgRasterDimensions(svgText, targetSize);
      const svgUrl = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
      let img;
      try {
        img = await loadHtmlImage(svgUrl, signal);
      } finally {
        URL.revokeObjectURL(svgUrl);
      }
      if (canceled()) throw createAbortError();

      const offCanvas = document.createElement('canvas');
      offCanvas.width = width;
      offCanvas.height = height;
      const offCtx = offCanvas.getContext('2d');
      offCtx.imageSmoothingEnabled = true;
      offCtx.imageSmoothingQuality = 'high';
      offCtx.drawImage(img, 0, 0, width, height);

      let origData;
      try {
        origData = offCtx.getImageData(0, 0, width, height);
      } catch (err) {
        if (canceled()) throw createAbortError();
        throw new Error(getMessage('svgRasterizeFailed'));
      }
      if (canceled()) throw createAbortError();

      return { width, height, originalImageData: origData, canvas: offCanvas };
    }

    async function loadSvgItem(file, baseName, requestId, signal) {
      const canceled = () => signal.aborted || requestId !== loadRequestId;
      if (canceled()) throw createAbortError();

      const svgText = ensureSvgNamespace(await readFileText(file, signal));
      if (canceled()) throw createAbortError();

      const rendered = await rasterizeSvg(svgText, getSvgRenderTarget(), signal);
      if (canceled()) throw createAbortError();

      return {
        id: Math.random().toString(36).slice(2, 9),
        baseName: baseName,
        origName: file.name,
        width: rendered.width,
        height: rendered.height,
        originalImageData: rendered.originalImageData,
        canvas: rendered.canvas,
        isSvg: true,
        sourceSvg: svgText
      };
    }

    let svgRenderRequestId = 0;
    async function rerenderSvgItems() {
      const svgItems = loadedItems.filter(item => item.isSvg);
      if (!svgItems.length) return;
      const requestId = ++svgRenderRequestId;
      const targetSize = getSvgRenderTarget();
      if (svgRenderSizeSelect) svgRenderSizeSelect.disabled = true;

      try {
        const results = await Promise.all(svgItems.map(item =>
          rasterizeSvg(item.sourceSvg, targetSize, null, () => requestId !== svgRenderRequestId)
            .then(rendered => ({ item, rendered }))
            .catch(err => {
              if (requestId === svgRenderRequestId) {
                alert(getMessage('resizeError', item.origName, err.message));
              }
              return null;
            })
        ));

        if (requestId !== svgRenderRequestId) return;
        results.forEach(entry => {
          if (!entry || !loadedItems.includes(entry.item)) return;
          entry.item.width = entry.rendered.width;
          entry.item.height = entry.rendered.height;
          entry.item.originalImageData = entry.rendered.originalImageData;
          entry.item.canvas = entry.rendered.canvas;
          entry.item.thumbSource = null;
          entry.item.thumbAdjustedPercent = null;
          entry.item.thumbAdjustedData = null;
        });
        renderWorkspace();
      } finally {
        if (requestId === svgRenderRequestId && svgRenderSizeSelect) {
          svgRenderSizeSelect.disabled = false;
        }
      }
    }

    function processFileList(fileList) {
      const allowedExt = /\.(png|jpe?g|webp|bmp|tga|gif|ico|svg)$/i;
      const validFiles = Array.from(fileList).filter(
        f => f.type.startsWith('image/') || allowedExt.test(f.name)
      );

      if (!validFiles.length) {
        alert(getMessage('selectValid'));
        return;
      }

      const requestId = loadRequestId;
      const loadPromises = validFiles.map(file => {
        return new Promise(resolve => {
          let cancelLoad = () => {};
          const finish = value => {
            pendingFileLoads.delete(cancelLoad);
            resolve(value);
          };
          const trackCancel = fn => {
            cancelLoad = fn;
            pendingFileLoads.add(fn);
          };
          const isTga = file.name.toLowerCase().endsWith('.tga');
          const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
          const baseName = file.name.replace(/\.[^/.]+$/, '');

          if (isSvg) {
            const controller = new AbortController();
            trackCancel(() => controller.abort());
            loadSvgItem(file, baseName, requestId, controller.signal)
              .then(finish)
              .catch(err => {
                if (requestId === loadRequestId) {
                  alert(getMessage('readError', file.name, err.message));
                }
                finish(null);
              });
            return;
          }

          if (isTga) {
            const reader = new FileReader();
            trackCancel(() => {
              reader.onload = null;
              reader.onerror = null;
              if (reader.readyState === FileReader.LOADING) reader.abort();
              finish(null);
            });
            reader.onload = function(event) {
              try {
                const decoded = decodeTGAToCanvas(event.target.result);
                finish({
                  id: Math.random().toString(36).slice(2, 9),
                  baseName: baseName,
                  origName: file.name,
                  width: decoded.canvas.width,
                  height: decoded.canvas.height,
                  originalImageData: decoded.origData,
                  canvas: decoded.canvas
                });
              } catch (err) {
                alert(getMessage('readError', file.name, err.message));
                finish(null);
              }
            };
            reader.onerror = () => {
              if (requestId === loadRequestId) {
                alert(getMessage('readError', file.name, (reader.error && reader.error.message) || getMessage('fileReadFailed')));
              }
              finish(null);
            };
            reader.readAsArrayBuffer(file);
          } else {
            const reader = new FileReader();
            let img = null;
            trackCancel(() => {
              reader.onload = null;
              reader.onerror = null;
              if (reader.readyState === FileReader.LOADING) reader.abort();
              if (img) {
                img.onload = null;
                img.onerror = null;
                img.src = '';
              }
              finish(null);
            });
            reader.onload = function(event) {
              img = new Image();
              img.onload = function() {
                try {
                  const width = img.naturalWidth || img.width;
                  const height = img.naturalHeight || img.height;
                  validateImageDimensions(width, height);

                  const offCanvas = document.createElement('canvas');
                  offCanvas.width = width;
                  offCanvas.height = height;
                  const offCtx = offCanvas.getContext('2d');
                  offCtx.drawImage(img, 0, 0);
                  const origData = offCtx.getImageData(0, 0, width, height);

                  finish({
                    id: Math.random().toString(36).slice(2, 9),
                    baseName: baseName,
                    origName: file.name,
                    width: width,
                    height: height,
                    originalImageData: origData,
                    canvas: offCanvas
                  });
                } catch (err) {
                  alert(getMessage('readError', file.name, err.message));
                  finish(null);
                }
              };
              img.onerror = function() {
                finish(null);
              };
              img.src = event.target.result;
            };
            reader.onerror = () => {
              if (requestId === loadRequestId) {
                alert(getMessage('readError', file.name, (reader.error && reader.error.message) || getMessage('fileReadFailed')));
              }
              finish(null);
            };
            reader.readAsDataURL(file);
          }
        });
      });

      Promise.all(loadPromises).then(results => {
        if (requestId !== loadRequestId) return;
        const validItems = results.filter(Boolean);
        loadedItems = loadedItems.concat(validItems);
        renderWorkspace();
      });
    }
    function renderWorkspace() {
      if (!loadedItems.length) {
        workspaceSection.classList.add('tga-hidden');
        return;
      }

      workspaceSection.classList.remove('tga-hidden');
      const fmt = outputFormatSelect.value;

      const percent = parseFloat(brightnessRange.value) || 0;

      if (loadedItems.length === 1) {
        const item = loadedItems.at(0);
        singlePreviewContainer.classList.remove('tga-hidden');
        batchPreviewContainer.classList.add('tga-hidden');
        downloadSingleBtn.classList.remove('tga-hidden');
        downloadZipBtn.classList.add('tga-hidden');

        loadedItems.forEach(other => {
          other.previewCanvas = null;
          other.previewCtx = null;
        });

        singleCanvas.width = item.width;
        singleCanvas.height = item.height;
        singleCtx.putImageData(getAdjustedImageData(item, percent), 0, 0);
        singleFileMeta.textContent = item.origName + ' (' + item.width + 'x' + item.height + ' px)';
      } else {
        singlePreviewContainer.classList.add('tga-hidden');
        batchPreviewContainer.classList.remove('tga-hidden');
        downloadSingleBtn.classList.add('tga-hidden');
        downloadZipBtn.classList.remove('tga-hidden');

        batchCount.textContent = loadedItems.length;
        batchGrid.innerHTML = '';

        loadedItems.forEach(item => {
          const card = document.createElement('div');
          card.className = 'tga-item-card';

          const thumbWrap = document.createElement('div');
          thumbWrap.className = 'tga-item-thumb tga-checker';
          const thumbCanvas = document.createElement('canvas');
          const thumbData = getThumbAdjustedImageData(item, percent);
          thumbCanvas.width = thumbData.width;
          thumbCanvas.height = thumbData.height;
          const thumbCtx = thumbCanvas.getContext('2d');
          thumbCtx.putImageData(thumbData, 0, 0);
          item.previewCanvas = thumbCanvas;
          item.previewCtx = thumbCtx;
          thumbWrap.appendChild(thumbCanvas);

          const title = document.createElement('div');
          title.className = 'tga-item-name';
          title.title = item.baseName + '.' + fmt;
          title.textContent = item.baseName + '.' + fmt;

          const dims = document.createElement('div');
          dims.className = 'tga-item-meta';
          dims.textContent = item.width + ' x ' + item.height + ' px';

          const btnRow = document.createElement('div');
          btnRow.className = 'tga-item-actions';

          const dlOneBtn = document.createElement('button');
          dlOneBtn.type = 'button';
          dlOneBtn.className = 'tga-btn-sm';
          dlOneBtn.textContent = getMessage('downloadItem', fmt.toUpperCase());
          dlOneBtn.onclick = () => downloadSingleItem(item);

          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'tga-btn-del';
          removeBtn.title = getMessage('removeTitle');
          removeBtn.textContent = '×';
          removeBtn.onclick = () => {
            loadedItems = loadedItems.filter(x => x.id !== item.id);
            renderWorkspace();
          };

          btnRow.appendChild(dlOneBtn);
          btnRow.appendChild(removeBtn);

          card.appendChild(thumbWrap);
          card.appendChild(title);
          card.appendChild(dims);
          card.appendChild(btnRow);
          batchGrid.appendChild(card);
        });
      }

      syncFormatUI();
      applyInstantPreviewFilter();
    }

    function applyInstantPreviewFilter() {
      const percent = parseFloat(brightnessRange.value) || 0;
      if (loadedItems.length === 1) {
        const item = loadedItems[0];
        singleCtx.putImageData(getAdjustedImageData(item, percent), 0, 0);
      }
      loadedItems.forEach(item => {
        if (item.previewCtx) {
          item.previewCtx.putImageData(getThumbAdjustedImageData(item, percent), 0, 0);
        }
      });
    }

    let previewFrameId = 0;
    function schedulePreviewUpdate() {
      if (previewFrameId) return;
      previewFrameId = requestAnimationFrame(() => {
        previewFrameId = 0;
        applyInstantPreviewFilter();
      });
    }

    brightnessRange.addEventListener('input', function() {
      brightnessNumber.value = this.value;
      schedulePreviewUpdate();
    });

    brightnessNumber.addEventListener('input', function() {
      let val = parseInt(this.value, 10);
      if (isNaN(val)) val = 0;
      if (val < -100) val = -100;
      if (val > 100) val = 100;
      brightnessRange.value = val;
      schedulePreviewUpdate();
    });

    function computeAdjustedImageData(ctx, origData, percent) {
      const src = origData.data;
      const output = ctx.createImageData(origData.width, origData.height);
      const dst = output.data;
      const factor = Math.abs(percent) / 100;
      const len = src.length;

      if (percent > 0) {
        for (let i = 0; i < len; i += 4) {
          dst[i]     = Math.round(src[i]     + (255 - src[i])     * factor);
          dst[i + 1] = Math.round(src[i + 1] + (255 - src[i + 1]) * factor);
          dst[i + 2] = Math.round(src[i + 2] + (255 - src[i + 2]) * factor);
          dst[i + 3] = src[i + 3];
        }
      } else if (percent < 0) {
        const keep = 1 - factor;
        for (let i = 0; i < len; i += 4) {
          dst[i]     = Math.round(src[i]     * keep);
          dst[i + 1] = Math.round(src[i + 1] * keep);
          dst[i + 2] = Math.round(src[i + 2] * keep);
          dst[i + 3] = src[i + 3];
        }
      } else {
        dst.set(src);
      }

      return output;
    }

    const THUMB_MAX_DIMENSION = 256;

    function getThumbSource(item) {
      if (!item.thumbSource) {
        const scale = Math.min(1, THUMB_MAX_DIMENSION / Math.max(item.width, item.height));
        const w = Math.max(1, Math.round(item.width * scale));
        const h = Math.max(1, Math.round(item.height * scale));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = w;
        thumbCanvas.height = h;
        const thumbCtx = thumbCanvas.getContext('2d');
        thumbCtx.imageSmoothingQuality = 'high';
        thumbCtx.drawImage(item.canvas, 0, 0, w, h);
        item.thumbSource = thumbCtx.getImageData(0, 0, w, h);
      }
      return item.thumbSource;
    }

    function getThumbAdjustedImageData(item, percent) {
      if (percent === 0) return getThumbSource(item);
      if (item.thumbAdjustedPercent !== percent || !item.thumbAdjustedData) {
        const source = getThumbSource(item);
        item.thumbAdjustedData = computeAdjustedImageData(item.canvas.getContext('2d'), source, percent);
        item.thumbAdjustedPercent = percent;
      }
      return item.thumbAdjustedData;
    }

    function getAdjustedImageData(item, percent) {
      if (percent === 0) return item.originalImageData;
      return computeAdjustedImageData(item.canvas.getContext('2d'), item.originalImageData, percent);
    }

    function getSuffix() {
      const val = parseInt(brightnessRange.value, 10) || 0;
      if (val > 0) return '_lightened_' + val + 'pct';
      if (val < 0) return '_darkened_' + Math.abs(val) + 'pct';
      return '';
    }

    function canvasToBlobAsync(canvas, mime, quality) {
      return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error(getMessage('encodeFailed', mime)));
        }, mime, quality);
      });
    }

    function requireBlobType(blob, mime) {
      if (!blob || blob.type !== mime) {
        throw new Error(getMessage('encodeFailed', mime));
      }
      return blob;
    }

    function uint8ArrayToBase64(bytes) {
      const chunkSize = 0x8000;
      let binary = '';
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
      }
      return btoa(binary);
    }

    function createEmbeddedRasterSvg(width, height, pngBytes) {
      const base64 = uint8ArrayToBase64(pngBytes);
      return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">\n' +
        '  <image width="' + width + '" height="' + height + '" href="data:image/png;base64,' + base64 + '"/>\n' +
        '</svg>\n';
    }

    async function encodeItemToTargetFormat(item) {
      const fmt = outputFormatSelect.value;
      const percent = parseFloat(brightnessRange.value) || 0;
      const quality = (parseInt(qualityRange.value, 10) || 90) / 100;

      const baseCanvas = document.createElement('canvas');
      baseCanvas.width = item.width;
      baseCanvas.height = item.height;
      const baseCtx = baseCanvas.getContext('2d');
      const adjusted = getAdjustedImageData(item, percent);
      baseCtx.putImageData(adjusted, 0, 0);

      if (fmt === 'svg') {
        // Keep SVG-to-SVG conversions as real vectors when no brightness change is requested.
        if (item.sourceSvg && percent === 0) {
          return { blob: new Blob([item.sourceSvg], { type: 'image/svg+xml;charset=utf-8' }), ext: 'svg' };
        }
        const pngBlob = requireBlobType(await canvasToBlobAsync(baseCanvas, 'image/png', 1), 'image/png');
        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        const svgText = createEmbeddedRasterSvg(item.width, item.height, pngBytes);
        return { blob: new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }), ext: 'svg' };
      }

      if (fmt === 'tga') {
        const buf = createTGABuffer(item.width, item.height, adjusted.data);
        return { blob: new Blob([buf], { type: 'image/x-tga' }), ext: 'tga' };
      }

      if (fmt === 'bmp') {
        const buf = createBMPBuffer(item.width, item.height, adjusted.data);
        return { blob: new Blob([buf], { type: 'image/bmp' }), ext: 'bmp' };
      }

      if (fmt === 'ico') {
        const size = parseInt(icoSizeSelect.value, 10) || 32;
        const icoCanvas = document.createElement('canvas');
        icoCanvas.width = size;
        icoCanvas.height = size;
        const icoCtx = icoCanvas.getContext('2d');
        icoCtx.imageSmoothingEnabled = true;
        icoCtx.imageSmoothingQuality = 'high';
        icoCtx.drawImage(baseCanvas, 0, 0, size, size);

        const pngBlob = requireBlobType(await canvasToBlobAsync(icoCanvas, 'image/png', 1), 'image/png');
        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        const icoBuf = createICOBuffer(size, pngBytes);
        return { blob: new Blob([icoBuf], { type: 'image/x-icon' }), ext: 'ico' };
      }

      if (fmt === 'jpg') {
        // Fill transparent pixels with white before exporting JPEG
        const jpgCanvas = document.createElement('canvas');
        jpgCanvas.width = item.width;
        jpgCanvas.height = item.height;
        const jpgCtx = jpgCanvas.getContext('2d');
        jpgCtx.fillStyle = '#ffffff';
        jpgCtx.fillRect(0, 0, item.width, item.height);
        jpgCtx.drawImage(baseCanvas, 0, 0);
        const blob = requireBlobType(await canvasToBlobAsync(jpgCanvas, 'image/jpeg', quality), 'image/jpeg');
        return { blob: blob, ext: 'jpg' };
      }

      if (fmt === 'webp') {
        let webpBlob = null;
        try {
          webpBlob = await canvasToBlobAsync(baseCanvas, 'image/webp', quality);
        } catch (err) {
          webpBlob = null;
        }
        if (webpBlob && webpBlob.type === 'image/webp') {
          return { blob: webpBlob, ext: 'webp' };
        }
        // Some browsers silently fall back to PNG when WebP encoding is unsupported.
        if (!webpFallbackWarned) {
          webpFallbackWarned = true;
          alert(getMessage('webpFallback'));
        }
        const pngBlob = requireBlobType(await canvasToBlobAsync(baseCanvas, 'image/png', 1), 'image/png');
        return { blob: pngBlob, ext: 'png' };
      }

      const pngBlob = requireBlobType(await canvasToBlobAsync(baseCanvas, 'image/png', 1), 'image/png');
      return { blob: pngBlob, ext: 'png' };
    }
    async function downloadSingleItem(item) {
      try {
        const result = await encodeItemToTargetFormat(item);
        const icoTag = result.ext === 'ico' ? '_' + icoSizeSelect.value + 'px' : '';
        triggerDownload(result.blob, item.baseName + icoTag + getSuffix() + '.' + result.ext);
      } catch (err) {
        alert(getMessage('downloadError', item.origName, err.message));
      }
    }

    downloadSingleBtn.addEventListener('click', function() {
      if (loadedItems.length === 1) {
        downloadSingleItem(loadedItems.at(0));
      }
    });

    downloadZipBtn.addEventListener('click', function() {
      if (!loadedItems.length) return;

      const originalHTML = downloadZipBtn.innerHTML;
      downloadZipBtn.disabled = true;
      downloadZipBtn.innerHTML = '<span class="tga-spinner"></span>' + escapeHtml(getMessage('buildingZip', loadedItems.length));

      setTimeout(async function() {
        try {
          const suffix = getSuffix();
          const usedNames = new Set();
          const zipEntries = [];

          for (let i = 0; i < loadedItems.length; i++) {
            const item = loadedItems.at(i);
            const result = await encodeItemToTargetFormat(item);
            const icoTag = result.ext === 'ico' ? '_' + icoSizeSelect.value + 'px' : '';
            const baseName = item.baseName + icoTag + suffix;

            let finalName = baseName + '.' + result.ext;
            let count = 2;
            while (usedNames.has(finalName)) {
              finalName = baseName + '_' + count + '.' + result.ext;
              count++;
            }
            usedNames.add(finalName);

            const bytes = new Uint8Array(await result.blob.arrayBuffer());
            zipEntries.push({
              name: finalName,
              data: bytes
            });
          }

          const zipBlob = buildUncompressedZip(zipEntries);
          const fmt = outputFormatSelect.value;
          triggerDownload(zipBlob, 'converted_' + fmt + '_files' + suffix + '.zip');
        } catch (err) {
          alert(getMessage('zipError', err.message));
        } finally {
          downloadZipBtn.disabled = false;
          downloadZipBtn.innerHTML = originalHTML;
        }
      }, 50);
    });

    function triggerDownload(blob, filename) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function createTGABuffer(width, height, rgbaData) {
      const headerSize = 18;
      const pixelBytes = width * height * 4;
      const buffer = new ArrayBuffer(headerSize + pixelBytes);
      const view = new DataView(buffer);

      view.setUint8(2, 2);
      view.setUint16(12, width, true);
      view.setUint16(14, height, true);
      view.setUint8(16, 32);
      view.setUint8(17, 40);

      let offset = headerSize;
      for (let i = 0; i < rgbaData.length; i += 4) {
        view.setUint8(offset++, rgbaData.at(i + 2));
        view.setUint8(offset++, rgbaData.at(i + 1));
        view.setUint8(offset++, rgbaData.at(i));
        view.setUint8(offset++, rgbaData.at(i + 3));
      }

      return buffer;
    }

    function createBMPBuffer(width, height, rgbaData) {
      const rowStride = Math.floor((24 * width + 31) / 32) * 4;
      const pixelArraySize = rowStride * height;
      const fileSize = 54 + pixelArraySize;
      const buffer = new ArrayBuffer(fileSize);
      const view = new DataView(buffer);

      view.setUint8(0, 0x42);
      view.setUint8(1, 0x4D);
      view.setUint32(2, fileSize, true);
      view.setUint32(10, 54, true);
      view.setUint32(14, 40, true);
      view.setInt32(18, width, true);
      view.setInt32(22, height, true);
      view.setUint16(26, 1, true);
      view.setUint16(28, 24, true);
      view.setUint32(34, pixelArraySize, true);

      const outBytes = new Uint8Array(buffer);
      for (let y = 0; y < height; y++) {
        const srcRow = height - 1 - y;
        let dstOffset = 54 + y * rowStride;
        for (let x = 0; x < width; x++) {
          const srcIdx = (srcRow * width + x) * 4;
          const alpha = rgbaData.at(srcIdx + 3) / 255;
          // Blend transparent areas onto white for 24-bit BMP
          const r = Math.round(rgbaData.at(srcIdx) * alpha + 255 * (1 - alpha));
          const g = Math.round(rgbaData.at(srcIdx + 1) * alpha + 255 * (1 - alpha));
          const b = Math.round(rgbaData.at(srcIdx + 2) * alpha + 255 * (1 - alpha));
          outBytes.set([b, g, r], dstOffset);
          dstOffset += 3;
        }
      }

      return buffer;
    }

    function createICOBuffer(size, pngBytes) {
      const headerSize = 22;
      const buffer = new ArrayBuffer(headerSize + pngBytes.length);
      const view = new DataView(buffer);

      view.setUint16(0, 0, true);
      view.setUint16(2, 1, true);
      view.setUint16(4, 1, true);
      view.setUint8(6, size >= 256 ? 0 : size);
      view.setUint8(7, size >= 256 ? 0 : size);
      view.setUint8(8, 0);
      view.setUint8(9, 0);
      view.setUint16(10, 1, true);
      view.setUint16(12, 32, true);
      view.setUint32(14, pngBytes.length, true);
      view.setUint32(18, headerSize, true);

      new Uint8Array(buffer, headerSize).set(pngBytes);
      return buffer;
    }

    function buildUncompressedZip(files) {
      const crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
          c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        crcTable.set([c], n);
      }

      function crc32(bytes) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) {
          const idx = (crc ^ bytes.at(i)) & 0xFF;
          crc = crcTable.at(idx) ^ (crc >>> 8);
        }
        return (crc ^ 0xFFFFFFFF) >>> 0;
      }

      const encoder = new TextEncoder();
      const utf8Flag = 0x0800; // General-purpose bit 11: UTF-8 encoded filenames
      const parts = [];
      const centralDir = [];
      let offset = 0;

      files.forEach(file => {
        const nameBytes = encoder.encode(file.name);
        const data = file.data;
        const checksum = crc32(data);

        const localHeader = new ArrayBuffer(30 + nameBytes.length);
        const lv = new DataView(localHeader);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, utf8Flag, true);
        lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, checksum, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        new Uint8Array(localHeader, 30).set(nameBytes);

        parts.push(localHeader, data);

        const centralHeader = new ArrayBuffer(46 + nameBytes.length);
        const cv = new DataView(centralHeader);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, utf8Flag, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, checksum, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        new Uint8Array(centralHeader, 46).set(nameBytes);

        centralDir.push(centralHeader);
        offset += localHeader.byteLength + data.length;
      });

      const centralSize = centralDir.reduce((sum, buf) => sum + buf.byteLength, 0);
      const endRecord = new ArrayBuffer(22);
      const ev = new DataView(endRecord);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, files.length, true);
      ev.setUint16(10, files.length, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      ev.setUint16(20, 0, true);

      return new Blob([...parts, ...centralDir, endRecord], { type: 'application/zip' });
    }
  }

  function initAll() {
    document.querySelectorAll('[data-tga-app]').forEach(initConverter);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  } else {
    initAll();
  }
})();
