"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawCircle = drawCircle;
const engine_1 = require("@tsparticles/engine");
const minAngle = 0;
function drawCircle(data) {
    const { context, particle, radius } = data;
    particle.circleRange ??= { min: minAngle, max: engine_1.doublePI };
    const circleRange = particle.circleRange;
    context.arc(engine_1.originPoint.x, engine_1.originPoint.y, radius, circleRange.min, circleRange.max, false);
}
