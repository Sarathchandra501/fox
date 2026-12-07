"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmojiDrawer = void 0;
const engine_1 = require("@tsparticles/engine");
const Utils_js_1 = require("./Utils.js");
const canvas_utils_1 = require("@tsparticles/canvas-utils");
const defaultFont = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif', noPadding = 0, firstItem = 0;
class EmojiDrawer {
    #emojiShapeDict = new Map();
    destroy() {
        for (const [key, data] of this.#emojiShapeDict) {
            if (data instanceof ImageBitmap) {
                data.close();
            }
            this.#emojiShapeDict.delete(key);
        }
    }
    draw(data) {
        const key = data.particle.emojiDataKey;
        if (!key) {
            return;
        }
        const image = this.#emojiShapeDict.get(key);
        if (!image) {
            return;
        }
        (0, Utils_js_1.drawEmoji)(data, image);
    }
    async init(container) {
        const options = container.actualOptions, shapeData = options.particles.shape;
        if (!Utils_js_1.validTypes.some(t => (0, engine_1.isInArray)(t, shapeData.type))) {
            return;
        }
        const promises = [(0, canvas_utils_1.loadFont)(defaultFont)], shapeOptions = Utils_js_1.validTypes.map(t => shapeData.options[t])[firstItem];
        (0, engine_1.executeOnSingleOrMultiple)(shapeOptions, shape => {
            if (shape.font) {
                promises.push((0, canvas_utils_1.loadFont)(shape.font));
            }
        });
        await Promise.all(promises);
    }
    particleDestroy(particle) {
        particle.emojiDataKey = undefined;
    }
    particleInit(container, particle) {
        const shapeData = particle.shapeData;
        if (!shapeData.value) {
            return;
        }
        const emoji = (0, engine_1.itemFromSingleOrMultiple)(shapeData.value, particle.randomIndexData);
        if (!emoji) {
            return;
        }
        const emojiOptions = typeof emoji === "string"
            ? {
                font: shapeData.font ?? defaultFont,
                padding: shapeData.padding ?? noPadding,
                value: emoji,
            }
            : {
                font: defaultFont,
                padding: noPadding,
                ...shapeData,
                ...emoji,
            }, font = emojiOptions.font, value = emojiOptions.value, cacheKey = `${value}_${font}`;
        if (this.#emojiShapeDict.has(cacheKey)) {
            particle.emojiDataKey = cacheKey;
            return;
        }
        const padding = emojiOptions.padding * engine_1.double, maxSize = (0, engine_1.getRangeMax)(particle.size.value), fullSize = maxSize + padding, canvasSize = fullSize * engine_1.double, cacheCanvas = new OffscreenCanvas(canvasSize, canvasSize), context = cacheCanvas.getContext("2d", container.canvas.render.settings);
        if (!context) {
            return;
        }
        context.font = `400 ${(maxSize * engine_1.double).toString()}px ${font}`;
        context.textBaseline = "middle";
        context.textAlign = "center";
        context.fillText(value, fullSize, fullSize);
        const image = cacheCanvas instanceof HTMLCanvasElement ? cacheCanvas : cacheCanvas.transferToImageBitmap();
        this.#emojiShapeDict.set(cacheKey, image);
        particle.emojiDataKey = cacheKey;
    }
}
exports.EmojiDrawer = EmojiDrawer;
