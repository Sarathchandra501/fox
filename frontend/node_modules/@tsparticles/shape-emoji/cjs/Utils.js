"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validTypes = void 0;
exports.drawEmoji = drawEmoji;
const engine_1 = require("@tsparticles/engine");
exports.validTypes = ["emoji"];
function drawEmoji(data, image) {
    const { context, opacity } = data, previousAlpha = context.globalAlpha, diameter = image.width, radius = diameter * engine_1.half;
    context.globalAlpha = opacity;
    context.drawImage(image, -radius, -radius, diameter, diameter);
    context.globalAlpha = previousAlpha;
}
