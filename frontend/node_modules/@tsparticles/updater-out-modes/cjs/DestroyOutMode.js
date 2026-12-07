"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DestroyOutMode = void 0;
const engine_1 = require("@tsparticles/engine");
class DestroyOutMode {
    modes;
    constructor(_container) {
        this.modes = [engine_1.OutMode.destroy];
    }
    update(particle, direction, _delta, outMode) {
        if (!this.modes.includes(outMode)) {
            return;
        }
        switch (particle.outType) {
            case engine_1.ParticleOutType.normal:
            case engine_1.ParticleOutType.outside:
                if (particle.isInsideCanvasForOutMode(outMode, direction)) {
                    return;
                }
                break;
            case engine_1.ParticleOutType.inside: {
                const dx = particle.position.x - particle.moveCenter.x, dy = particle.position.y - particle.moveCenter.y, { x: vx, y: vy } = particle.velocity;
                if ((vx < engine_1.minVelocity && dx > particle.moveCenter.radius) ||
                    (vy < engine_1.minVelocity && dy > particle.moveCenter.radius) ||
                    (vx >= engine_1.minVelocity && dx < -particle.moveCenter.radius) ||
                    (vy >= engine_1.minVelocity && dy < -particle.moveCenter.radius)) {
                    return;
                }
                break;
            }
        }
        particle.destroy(true);
    }
}
exports.DestroyOutMode = DestroyOutMode;
