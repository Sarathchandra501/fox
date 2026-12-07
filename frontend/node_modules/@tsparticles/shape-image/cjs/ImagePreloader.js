"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImagePreloaderPlugin = void 0;
const Preload_js_1 = require("./Options/Classes/Preload.js");
class ImagePreloaderPlugin {
    id = "image-preloader";
    #engine;
    constructor(engine) {
        this.#engine = engine;
    }
    async getPlugin(container) {
        const { ImagePreloaderInstance } = await import("./ImagePreloaderInstance.js");
        return new ImagePreloaderInstance(this.#engine, container);
    }
    loadOptions(_container, options, source) {
        if (!source?.preload) {
            return;
        }
        options.preload ??= [];
        const preloadOptions = options.preload;
        for (const item of source.preload) {
            const existing = preloadOptions.find(t => t.name === item.name || t.src === item.src);
            if (existing) {
                existing.load(item);
            }
            else {
                const preload = new Preload_js_1.Preload();
                preload.load(item);
                preloadOptions.push(preload);
            }
        }
    }
    needsPlugin() {
        return true;
    }
}
exports.ImagePreloaderPlugin = ImagePreloaderPlugin;
