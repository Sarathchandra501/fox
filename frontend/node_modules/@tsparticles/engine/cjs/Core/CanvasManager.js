"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CanvasManager = void 0;
const ErrorUtils_js_1 = require("../Utils/ErrorUtils.js");
const Utils_js_1 = require("../Utils/Utils.js");
const Constants_js_1 = require("./Utils/Constants.js");
const ColorUtils_js_1 = require("../Utils/ColorUtils.js");
const HdrMode_js_1 = require("../Enums/Modes/HdrMode.js");
const RenderManager_js_1 = require("./RenderManager.js");
const TypeUtils_js_1 = require("../Utils/TypeUtils.js");
const transferredCanvases = new WeakMap(), getTransferredCanvas = (canvas) => {
    const transferredCanvas = transferredCanvases.get(canvas);
    if (transferredCanvas) {
        return transferredCanvas;
    }
    if (typeof canvas.transferControlToOffscreen !== "function") {
        throw new TypeError((0, ErrorUtils_js_1.getErrorMessage)(ErrorUtils_js_1.ErrorCodes.offscreenCanvasUnsupported));
    }
    try {
        const offscreenCanvas = canvas.transferControlToOffscreen();
        transferredCanvases.set(canvas, offscreenCanvas);
        return offscreenCanvas;
    }
    catch {
        throw new TypeError((0, ErrorUtils_js_1.getErrorMessage)(ErrorUtils_js_1.ErrorCodes.offscreenCanvasTransferFailed));
    }
}, isHtmlCanvasElement = (canvas) => {
    return typeof HTMLCanvasElement !== "undefined" && canvas instanceof HTMLCanvasElement;
}, getEffectiveColorSpace = (context) => {
    if (!context) {
        return undefined;
    }
    const colorInfo = context;
    return colorInfo.getContextAttributes?.().colorSpace ?? undefined;
};
function setStyle(canvas, style, important = false) {
    if (!style) {
        return;
    }
    const element = canvas, elementStyle = element.style, keys = new Set();
    for (let i = 0; i < elementStyle.length; i++) {
        const key = elementStyle.item(i);
        if (!key) {
            continue;
        }
        keys.add(key);
    }
    for (let i = 0; i < style.length; i++) {
        const key = style.item(i);
        if (!key) {
            continue;
        }
        keys.add(key);
    }
    for (const key of keys) {
        const value = style.getPropertyValue(key);
        if (value) {
            elementStyle.setProperty(key, value, important ? "important" : "");
        }
        else {
            elementStyle.removeProperty(key);
        }
    }
}
class CanvasManager {
    domElement;
    render;
    renderCanvas;
    size;
    zoom = Constants_js_1.defaultZoom;
    #container;
    #generated;
    #hdrMediaListeners;
    #mutationObserver;
    #originalStyle;
    #pluginManager;
    #pointerEvents;
    #resizePlugins;
    #standardSize;
    #zoomCenter;
    constructor(pluginManager, container) {
        this.#pluginManager = pluginManager;
        this.#container = container;
        this.render = new RenderManager_js_1.RenderManager(pluginManager, container, this);
        this.#standardSize = {
            height: 0,
            width: 0,
        };
        const pxRatio = container.retina.pixelRatio, stdSize = this.#standardSize;
        this.size = {
            height: stdSize.height * pxRatio,
            width: stdSize.width * pxRatio,
        };
        this.#generated = false;
        this.#resizePlugins = [];
        this.#pointerEvents = "none";
    }
    get #fullScreen() {
        return this.#container.actualOptions.fullScreen.enable;
    }
    destroy() {
        this.stop();
        if (this.#generated) {
            const element = this.domElement;
            element?.remove();
            this.domElement = undefined;
            this.renderCanvas = undefined;
        }
        else {
            this.#resetOriginalStyle();
        }
        this.render.destroy();
        this.#resizePlugins = [];
    }
    getZoomCenter() {
        const pxRatio = this.#container.retina.pixelRatio, { width, height } = this.size;
        if (this.#zoomCenter) {
            return this.#zoomCenter;
        }
        return {
            x: (width * Constants_js_1.half) / pxRatio,
            y: (height * Constants_js_1.half) / pxRatio,
        };
    }
    init() {
        this.#safeMutationObserver(obs => {
            obs.disconnect();
        });
        this.#mutationObserver = (0, Utils_js_1.safeMutationObserver)(records => {
            for (const record of records) {
                if (record.type === "attributes" && record.attributeName === "style") {
                    this.#repairStyle();
                }
            }
        });
        this.resize();
        this.#initStyle();
        this.#safeMutationObserver(obs => {
            const element = this.domElement;
            if (!element || !(element instanceof Node)) {
                return;
            }
            obs.observe(element, { attributes: true });
        });
        this.initPlugins();
        this.#initContext();
        this.initBackground();
        this.#initHdrListeners();
        this.render.init();
    }
    initBackground() {
        const container = this.#container, options = container.actualOptions, background = options.background, element = this.domElement;
        if (!element) {
            return;
        }
        const elementStyle = element.style, color = (0, ColorUtils_js_1.rangeColorToRgb)(this.#pluginManager, background.color);
        if (color) {
            const hdrOptions = container.actualOptions.hdr;
            elementStyle.backgroundColor = (0, ColorUtils_js_1.getStyleFromRgb)(color, container.hdr, background.opacity, hdrOptions.peakNits, (0, TypeUtils_js_1.toEnumValue)(HdrMode_js_1.HdrMode, hdrOptions.mode, HdrMode_js_1.HdrMode.standard));
        }
        else {
            elementStyle.backgroundColor = "";
        }
        elementStyle.backgroundImage = background.image || "";
        elementStyle.backgroundPosition = background.position || "";
        elementStyle.backgroundRepeat = background.repeat || "";
        elementStyle.backgroundSize = background.size || "";
    }
    initPlugins() {
        this.#resizePlugins = [];
        for (const plugin of this.#container.plugins) {
            if (plugin.resize) {
                this.#resizePlugins.push(plugin);
            }
        }
    }
    loadCanvas(canvas) {
        if (this.#generated && this.domElement) {
            this.domElement.remove();
        }
        const domCanvas = isHtmlCanvasElement(canvas) ? canvas : undefined;
        this.domElement = domCanvas;
        this.#generated = domCanvas ? domCanvas.dataset[Constants_js_1.generatedAttribute] === "true" : false;
        this.renderCanvas = domCanvas ? getTransferredCanvas(domCanvas) : canvas;
        const domElement = this.domElement;
        if (domElement) {
            domElement.ariaHidden = "true";
            this.#originalStyle = (0, Utils_js_1.cloneStyle)(domElement.style);
        }
        const standardSize = this.#standardSize, renderCanvas = this.renderCanvas;
        if (domElement) {
            standardSize.height = domElement.offsetHeight;
            standardSize.width = domElement.offsetWidth;
        }
        else {
            standardSize.height = renderCanvas.height;
            standardSize.width = renderCanvas.width;
        }
        const pxRatio = this.#container.retina.pixelRatio, retinaSize = this.size;
        renderCanvas.height = retinaSize.height = standardSize.height * pxRatio;
        renderCanvas.width = retinaSize.width = standardSize.width * pxRatio;
    }
    resize() {
        const element = this.domElement;
        if (!element) {
            return false;
        }
        const container = this.#container, renderCanvas = this.renderCanvas;
        if (renderCanvas === undefined) {
            return false;
        }
        const currentSize = container.canvas.#standardSize, newSize = {
            width: element.offsetWidth,
            height: element.offsetHeight,
        }, pxRatio = container.retina.pixelRatio, retinaSize = {
            width: newSize.width * pxRatio,
            height: newSize.height * pxRatio,
        };
        if (newSize.height === currentSize.height &&
            newSize.width === currentSize.width &&
            retinaSize.height === renderCanvas.height &&
            retinaSize.width === renderCanvas.width) {
            return false;
        }
        const oldSize = { ...currentSize };
        currentSize.height = newSize.height;
        currentSize.width = newSize.width;
        const canvasSize = this.size;
        renderCanvas.width = canvasSize.width = retinaSize.width;
        renderCanvas.height = canvasSize.height = retinaSize.height;
        if (this.#container.started) {
            container.particles.setResizeFactor({
                width: currentSize.width / oldSize.width,
                height: currentSize.height / oldSize.height,
            });
        }
        return true;
    }
    setPointerEvents(type) {
        const element = this.domElement;
        if (!element) {
            return;
        }
        this.#pointerEvents = type;
        this.#repairStyle();
    }
    setZoom(zoomLevel, center) {
        this.zoom = zoomLevel;
        this.#zoomCenter = center;
    }
    stop() {
        this.#safeMutationObserver(obs => {
            obs.disconnect();
        });
        this.#mutationObserver = undefined;
        this.#removeHdrListeners();
        this.render.stop();
    }
    async windowResize() {
        if (!this.domElement || !this.resize()) {
            return;
        }
        const container = this.#container, needsRefresh = container.updateActualOptions();
        container.particles.setDensity();
        this.#applyResizePlugins();
        if (needsRefresh) {
            await container.refresh();
        }
    }
    #applyResizePlugins() {
        for (const plugin of this.#resizePlugins) {
            plugin.resize?.();
        }
    }
    #initContext() {
        const container = this.#container, canSupportHdr = container.actualOptions.hdr.enable &&
            (0, Utils_js_1.safeMatchMedia)("(color-gamut: p3)")?.matches &&
            (0, Utils_js_1.safeMatchMedia)("(dynamic-range: high)")?.matches;
        container.hdrMode = (0, TypeUtils_js_1.toEnumValue)(HdrMode_js_1.HdrMode, container.actualOptions.hdr.mode, HdrMode_js_1.HdrMode.standard);
        container.peakNits = container.actualOptions.hdr.peakNits;
        const renderCanvas = this.renderCanvas;
        if (!renderCanvas) {
            container.hdr = canSupportHdr ?? false;
            return;
        }
        this.render.setContextSettings({
            alpha: true,
            desynchronized: true,
            willReadFrequently: false,
            ...(canSupportHdr
                ? { colorSpace: "display-p3", colorType: "float16" }
                : { colorSpace: "srgb" }),
        });
        let context;
        try {
            context = renderCanvas.getContext("2d", this.render.settings);
        }
        catch {
            context = null;
        }
        if (canSupportHdr && !context) {
            const sdrSettings = {
                alpha: true,
                desynchronized: true,
                willReadFrequently: false,
                colorSpace: "srgb",
            };
            this.render.setContextSettings(sdrSettings);
            try {
                context = renderCanvas.getContext("2d", sdrSettings);
            }
            catch {
                context = null;
            }
        }
        this.render.setContext(context);
        if (context) {
            const effectiveColorSpace = getEffectiveColorSpace(context);
            if (effectiveColorSpace !== undefined) {
                container.hdr = effectiveColorSpace === "display-p3";
            }
        }
    }
    #initHdrListeners() {
        this.#removeHdrListeners();
        const p3Query = (0, Utils_js_1.safeMatchMedia)("(color-gamut: p3)"), hdrQuery = (0, Utils_js_1.safeMatchMedia)("(dynamic-range: high)"), handleChange = () => {
            this.#initContext();
            this.initBackground();
        }, listeners = [];
        if (p3Query) {
            p3Query.addEventListener("change", handleChange);
            listeners.push({ handler: handleChange, mql: p3Query });
        }
        if (hdrQuery) {
            hdrQuery.addEventListener("change", handleChange);
            listeners.push({ handler: handleChange, mql: hdrQuery });
        }
        this.#hdrMediaListeners = listeners;
    }
    #initStyle() {
        const element = this.domElement, options = this.#container.actualOptions;
        if (!element) {
            return;
        }
        if (this.#fullScreen) {
            this.#setFullScreenStyle();
        }
        else {
            this.#resetOriginalStyle();
        }
        for (const key in options.style) {
            if (!key || !(key in options.style)) {
                continue;
            }
            const value = options.style[key];
            if (!value) {
                continue;
            }
            element.style.setProperty(key, value, "important");
        }
    }
    #removeHdrListeners() {
        if (!this.#hdrMediaListeners) {
            return;
        }
        for (const { handler, mql } of this.#hdrMediaListeners) {
            mql.removeEventListener("change", handler);
        }
        this.#hdrMediaListeners = undefined;
    }
    #repairStyle() {
        const element = this.domElement;
        if (!element) {
            return;
        }
        this.#safeMutationObserver(observer => {
            observer.disconnect();
        });
        this.#initStyle();
        this.initBackground();
        const pointerEvents = this.#pointerEvents;
        element.style.pointerEvents = pointerEvents;
        element.style.setProperty("pointer-events", pointerEvents);
        this.#safeMutationObserver(observer => {
            if (!(element instanceof Node)) {
                return;
            }
            observer.observe(element, { attributes: true });
        });
    }
    #resetOriginalStyle() {
        const element = this.domElement, originalStyle = this.#originalStyle;
        if (!element || !originalStyle) {
            return;
        }
        setStyle(element, originalStyle, true);
    }
    #safeMutationObserver(callback) {
        if (!this.#mutationObserver) {
            return;
        }
        callback(this.#mutationObserver);
    }
    #setFullScreenStyle() {
        const element = this.domElement;
        if (!element) {
            return;
        }
        setStyle(element, (0, Utils_js_1.getFullScreenStyle)(this.#container.actualOptions.fullScreen.zIndex), true);
    }
}
exports.CanvasManager = CanvasManager;
