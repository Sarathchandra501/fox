"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageDrawer = void 0;
const engine_1 = require("@tsparticles/engine");
const Utils_js_1 = require("./Utils.js");
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const sides = 12;
class ImageDrawer {
    #container;
    #engine;
    constructor(engine, container) {
        this.#engine = engine;
        this.#container = container;
    }
    draw(data) {
        const { context, radius, particle, opacity } = data, image = particle.image, element = image?.element;
        if (!image) {
            return;
        }
        context.globalAlpha = opacity;
        if (element) {
            const ratio = image.ratio, pos = {
                x: -radius,
                y: -radius,
            }, diameter = radius * engine_1.double;
            context.drawImage(element, pos.x, pos.y, diameter, diameter / ratio);
        }
        context.globalAlpha = engine_1.defaultAlpha;
    }
    getSidesCount() {
        return sides;
    }
    async init(container) {
        const options = container.actualOptions;
        if (!options.preload || !this.#engine.loadImage) {
            return;
        }
        const promises = [];
        for (const imageData of options.preload) {
            promises.push(this.#engine.loadImage(container, imageData));
        }
        await Promise.all(promises);
    }
    loadShape(particle) {
        const container = this.#container;
        if (!particle.shape || !Utils_js_1.shapeTypes.includes(particle.shape)) {
            return;
        }
        const imageData = particle.shapeData;
        if (!imageData) {
            return;
        }
        const images = this.#engine.getImages?.(container), image = images?.find((t) => t.name === imageData.name || t.source === imageData.src);
        if (image) {
            return;
        }
        void this.#loadImageShape(container, imageData).then(() => {
            this.loadShape(particle);
        });
    }
    particleInit(container, particle) {
        if (particle.shape !== "image" && particle.shape !== "images") {
            return;
        }
        const images = this.#engine.getImages?.(container), imageData = particle.shapeData;
        if (!imageData) {
            return;
        }
        const color = particle.getFillColor(), image = images?.find((t) => t.name === imageData.name || t.source === imageData.src);
        if (!image) {
            return;
        }
        const replaceColor = imageData.replaceColor;
        if (image.loading) {
            setTimeout(() => {
                this.particleInit(container, particle);
            });
            return;
        }
        void (async () => {
            let imageRes;
            if (image.svgData && color) {
                imageRes = await (0, Utils_js_1.replaceImageColor)(image, imageData, color, particle, container.hdr, container.peakNits, container.hdrMode);
            }
            else {
                imageRes = {
                    color,
                    data: image,
                    element: image.element,
                    loaded: true,
                    ratio: imageData.width && imageData.height ? imageData.width / imageData.height : (image.ratio ?? engine_1.defaultRatio),
                    replaceColor: replaceColor,
                    source: imageData.src,
                };
            }
            if (!imageRes.ratio) {
                imageRes.ratio = 1;
            }
            const close = imageData.close ?? particle.shapeClose, imageShape = {
                image: imageRes,
                close,
            };
            particle.image = imageShape.image;
            particle.shapeClose = imageShape.close;
        })();
    }
    #loadImageShape = async (container, imageShape) => {
        if (!this.#engine.loadImage) {
            throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.imageShapeNotInitialized));
        }
        await this.#engine.loadImage(container, {
            name: imageShape.name,
            replaceColor: imageShape.replaceColor,
            src: imageShape.src,
        });
    };
}
exports.ImageDrawer = ImageDrawer;
