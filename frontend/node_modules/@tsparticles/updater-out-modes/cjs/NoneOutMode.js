"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NoneOutMode = void 0;
const engine_1 = require("@tsparticles/engine");
class NoneOutMode {
    modes;
    #container;
    constructor(container) {
        this.#container = container;
        this.modes = [engine_1.OutMode.none];
    }
    update(particle, direction, _delta, outMode) {
        if (!this.modes.includes(outMode)) {
            return;
        }
        if ((particle.options.move.distance.horizontal &&
            (direction === engine_1.OutModeDirection.left || direction === engine_1.OutModeDirection.right)) ??
            (particle.options.move.distance.vertical &&
                (direction === engine_1.OutModeDirection.top || direction === engine_1.OutModeDirection.bottom))) {
            return;
        }
        const gravityOptions = particle.options.move.gravity, container = this.#container, canvasSize = container.canvas.size, pRadius = particle.getRadius();
        if (!gravityOptions.enable) {
            if ((particle.velocity.y > engine_1.minVelocity && particle.position.y <= canvasSize.height + pRadius) ||
                (particle.velocity.y < engine_1.minVelocity && particle.position.y >= -pRadius) ||
                (particle.velocity.x > engine_1.minVelocity && particle.position.x <= canvasSize.width + pRadius) ||
                (particle.velocity.x < engine_1.minVelocity && particle.position.x >= -pRadius)) {
                return;
            }
            if (!(0, engine_1.isPointInside)(particle.position, container.canvas.size, engine_1.originPoint, pRadius, direction)) {
                particle.destroy();
            }
        }
        else {
            const position = particle.position;
            if ((!gravityOptions.inverse &&
                position.y > canvasSize.height + pRadius &&
                direction === engine_1.OutModeDirection.bottom) ||
                (gravityOptions.inverse && position.y < -pRadius && direction === engine_1.OutModeDirection.top)) {
                particle.destroy();
            }
        }
    }
}
exports.NoneOutMode = NoneOutMode;
