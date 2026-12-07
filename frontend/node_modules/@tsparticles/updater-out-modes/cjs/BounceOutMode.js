"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BounceOutMode = void 0;
const engine_1 = require("@tsparticles/engine");
const Utils_js_1 = require("./Utils.js");
class BounceOutMode {
    modes;
    #container;
    #particleBouncePlugins;
    constructor(container) {
        this.#container = container;
        this.modes = [
            engine_1.OutMode.bounce,
            engine_1.OutMode.split,
        ];
        this.#particleBouncePlugins = container.plugins.filter(p => !!p.particleBounce);
    }
    update(particle, direction, delta, outMode) {
        if (!this.modes.includes(outMode)) {
            return;
        }
        for (const plugin of this.#particleBouncePlugins) {
            if (plugin.particleBounce?.(particle, delta, direction)) {
                return;
            }
        }
        const pos = particle.getPosition(), offset = particle.offset, size = particle.getRadius(), bounds = (0, engine_1.calculateBounds)(pos, size), canvasSize = this.#container.canvas.size, outOfCanvas = !particle.isInsideCanvasForOutMode(outMode, direction);
        (0, Utils_js_1.bounce)({ particle, outMode, direction, bounds, canvasSize, offset, outOfCanvas, size });
    }
}
exports.BounceOutMode = BounceOutMode;
