"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OverlapPluginInstance = void 0;
const engine_1 = require("@tsparticles/engine");
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const minRetries = 0;
class OverlapPluginInstance {
    #container;
    constructor(container) {
        this.#container = container;
    }
    checkParticlePosition(particle, position, tryCount) {
        return !this.#hasOverlaps(particle, position, tryCount);
    }
    #hasOverlaps(particle, pos, tryCount) {
        const collisionsOptions = particle.options.collisions;
        if (!collisionsOptions?.enable) {
            return false;
        }
        const overlapOptions = collisionsOptions.overlap;
        if (overlapOptions.enable) {
            return false;
        }
        const retries = overlapOptions.retries;
        if (retries >= minRetries && tryCount > retries) {
            throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.overlapNotPlaced));
        }
        return !!this.#container.particles.find(p => {
            const radius = particle.getRadius() + p.getRadius();
            return radius > 0 && (0, engine_1.getDistanceSq)(pos, p.position) < radius * radius;
        });
    }
}
exports.OverlapPluginInstance = OverlapPluginInstance;
