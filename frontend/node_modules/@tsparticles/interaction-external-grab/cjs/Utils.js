"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawGrabLine = drawGrabLine;
exports.drawGrab = drawGrab;
const engine_1 = require("@tsparticles/engine");
const canvas_utils_1 = require("@tsparticles/canvas-utils");
const defaultWidth = 0;
function drawGrabLine(context, width, begin, end, colorLine, opacity, hdr = false, peakNits, mode) {
    (0, canvas_utils_1.drawLine)(context, begin, end);
    context.strokeStyle = (0, engine_1.getStyleFromRgb)(colorLine, hdr, opacity, peakNits, mode);
    context.lineWidth = width;
    context.stroke();
}
function drawGrab(container, particle, lineColor, opacity, mousePos) {
    container.canvas.render.draw(ctx => {
        const beginPos = particle.getPosition();
        drawGrabLine(ctx, particle.retina.linksWidth ?? defaultWidth, beginPos, mousePos, lineColor, opacity, container.hdr, container.peakNits, container.hdrMode);
    });
}
