"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clickAttract = clickAttract;
exports.hoverAttract = hoverAttract;
const engine_1 = require("@tsparticles/engine");
const minFactor = 1, updateVector = engine_1.Vector.origin;
function processAttract(pluginManager, container, position, attractRadius, area, queryCb, onAttractParticle) {
    const attractOptions = container.actualOptions.interactivity?.modes.attract;
    if (!attractOptions) {
        return;
    }
    const query = container.particles.grid.query(area, queryCb);
    for (const particle of query) {
        const dx = particle.position.x - position.x, dy = particle.position.y - position.y, distance = (0, engine_1.hypot)(dx, dy), velocity = attractOptions.speed * attractOptions.factor, attractFactor = (0, engine_1.clamp)(pluginManager.getEasing(attractOptions.easing)(engine_1.identity - distance / attractRadius) * velocity, minFactor, attractOptions.maxSpeed);
        updateVector.x = !distance ? velocity : (dx / distance) * attractFactor;
        updateVector.y = !distance ? velocity : (dy / distance) * attractFactor;
        onAttractParticle?.(particle);
        particle.position.subFrom(updateVector);
    }
}
function clickAttract(pluginManager, container, interactivityData, enabledCb, onAttractParticle) {
    container.attract ??= { particles: [] };
    const { attract } = container;
    if (!attract.finish) {
        attract.count ??= 0;
        attract.count++;
        if (attract.count === container.particles.count) {
            attract.finish = true;
        }
    }
    if (attract.clicking) {
        const mousePos = interactivityData.mouse.clickPosition, attractRadius = container.retina.attractModeDistance;
        if (!attractRadius || attractRadius < engine_1.minRadius || !mousePos) {
            return;
        }
        processAttract(pluginManager, container, mousePos, attractRadius, new engine_1.Circle(mousePos.x, mousePos.y, attractRadius), (p) => enabledCb(p), onAttractParticle);
    }
    else if (attract.clicking === false) {
        attract.particles = [];
    }
}
function hoverAttract(pluginManager, container, interactivityData, enabledCb, onAttractParticle) {
    const mousePos = interactivityData.mouse.position, attractRadius = container.retina.attractModeDistance;
    if (!attractRadius || attractRadius < engine_1.minRadius || !mousePos) {
        return;
    }
    processAttract(pluginManager, container, mousePos, attractRadius, new engine_1.Circle(mousePos.x, mousePos.y, attractRadius), (p) => enabledCb(p), onAttractParticle);
}
