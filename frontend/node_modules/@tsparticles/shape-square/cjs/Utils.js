"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawSquare = drawSquare;
const engine_1 = require("@tsparticles/engine");
function drawSquare(data) {
    const { context, radius } = data, fixedRadius = radius * Math.SQRT1_2, fixedDiameter = fixedRadius * engine_1.double;
    context.rect(-fixedRadius, -fixedRadius, fixedDiameter, fixedDiameter);
}
