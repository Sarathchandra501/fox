import { getDistanceSq, getErrorMessage, } from "@tsparticles/engine";
import { ErrorCodes } from "./ErrorCodes.js";
const minRetries = 0;
export class OverlapPluginInstance {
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
            throw new Error(getErrorMessage(ErrorCodes.overlapNotPlaced));
        }
        return !!this.#container.particles.find(p => {
            const radius = particle.getRadius() + p.getRadius();
            return radius > 0 && getDistanceSq(pos, p.position) < radius * radius;
        });
    }
}
