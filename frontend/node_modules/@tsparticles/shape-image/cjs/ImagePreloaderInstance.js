"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImagePreloaderInstance = void 0;
class ImagePreloaderInstance {
    #container;
    #engine;
    constructor(engine, container) {
        this.#engine = engine;
        this.#container = container;
    }
    destroy() {
        this.#engine.images?.delete(this.#container);
    }
}
exports.ImagePreloaderInstance = ImagePreloaderInstance;
