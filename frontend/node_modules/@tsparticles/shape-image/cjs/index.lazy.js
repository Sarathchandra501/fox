"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadImageShape = loadImageShape;
const Utils_js_1 = require("./Utils.js");
const engine_1 = require("@tsparticles/engine");
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const ErrorMessages_js_1 = require("./ErrorMessages.js");
const extLength = 3;
function addLoadImageToEngine(engine) {
    engine.getImages ??= (container) => {
        engine.images ??= new Map();
        let images = engine.images.get(container);
        if (!images) {
            images = [];
            engine.images.set(container, images);
        }
        return images;
    };
    engine.loadImage ??= async (container, data) => {
        if (!engine.getImages) {
            throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.imageCollectionNotFound));
        }
        if (!data.name && !data.src) {
            throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.imageSourceNotFound));
        }
        engine.images ??= new Map();
        const containerImages = engine.getImages(container);
        if (containerImages.some((t) => t.name === data.name || t.source === data.src)) {
            return;
        }
        try {
            const image = {
                name: data.name ?? data.src,
                source: data.src,
                type: data.src.substring(data.src.length - extLength),
                error: false,
                loading: true,
                replaceColor: data.replaceColor,
                ratio: data.width && data.height ? data.width / data.height : undefined,
            };
            containerImages.push(image);
            engine.images.set(container, containerImages);
            let imageFunc;
            if (data.replaceColor) {
                const { downloadSvgImage } = await import("./Utils.js");
                imageFunc = downloadSvgImage;
            }
            else {
                const { loadImage } = await import("./Utils.js");
                imageFunc = loadImage;
            }
            await imageFunc(image);
        }
        catch {
            throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.imageNotFound, data.name ?? data.src));
        }
    };
}
async function loadImageShape(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        (0, engine_1.addErrorMessages)(ErrorMessages_js_1.ErrorMessages);
    }
    await engine.pluginManager.register(async (e) => {
        const { ImagePreloaderPlugin } = await import("./ImagePreloader.js");
        addLoadImageToEngine(e);
        e.pluginManager.addPlugin(new ImagePreloaderPlugin(e));
        e.pluginManager.addShape(Utils_js_1.shapeTypes, async (container) => {
            const { ImageDrawer } = await import("./ImageDrawer.js");
            return new ImageDrawer(e, container);
        });
    });
}
