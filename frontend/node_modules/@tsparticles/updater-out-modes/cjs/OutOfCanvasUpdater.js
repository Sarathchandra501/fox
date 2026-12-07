"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutOfCanvasUpdater = void 0;
const engine_1 = require("@tsparticles/engine");
const BounceOutMode_js_1 = require("./BounceOutMode.js");
const DestroyOutMode_js_1 = require("./DestroyOutMode.js");
const NoneOutMode_js_1 = require("./NoneOutMode.js");
const OutOutMode_js_1 = require("./OutOutMode.js");
const checkOutMode = (outModes, outMode) => {
    return (outModes.default === outMode ||
        outModes.bottom === outMode ||
        outModes.left === outMode ||
        outModes.right === outMode ||
        outModes.top === outMode);
};
class OutOfCanvasUpdater {
    updaters;
    #container;
    constructor(container) {
        this.#container = container;
        this.updaters = new Map();
    }
    init(particle) {
        this.#addUpdaterIfMissing(particle, engine_1.OutMode.bounce, container => new BounceOutMode_js_1.BounceOutMode(container));
        this.#addUpdaterIfMissing(particle, engine_1.OutMode.out, container => new OutOutMode_js_1.OutOutMode(container));
        this.#addUpdaterIfMissing(particle, engine_1.OutMode.destroy, container => new DestroyOutMode_js_1.DestroyOutMode(container));
        this.#addUpdaterIfMissing(particle, engine_1.OutMode.none, container => new NoneOutMode_js_1.NoneOutMode(container));
    }
    isEnabled(particle) {
        return !particle.destroyed && !particle.spawning;
    }
    update(particle, delta) {
        const outModes = particle.options.move.outModes;
        particle.justWarped = false;
        this.#updateOutMode(particle, delta, outModes.bottom ?? outModes.default, engine_1.OutModeDirection.bottom);
        this.#updateOutMode(particle, delta, outModes.left ?? outModes.default, engine_1.OutModeDirection.left);
        this.#updateOutMode(particle, delta, outModes.right ?? outModes.default, engine_1.OutModeDirection.right);
        this.#updateOutMode(particle, delta, outModes.top ?? outModes.default, engine_1.OutModeDirection.top);
    }
    #addUpdaterIfMissing(particle, outMode, getUpdater) {
        const outModes = particle.options.move.outModes;
        if (!this.updaters.has(outMode) && checkOutMode(outModes, outMode)) {
            this.updaters.set(outMode, getUpdater(this.#container));
        }
    }
    #updateOutMode(particle, delta, outMode, direction) {
        for (const updater of this.updaters.values()) {
            updater.update(particle, direction, delta, outMode);
        }
    }
}
exports.OutOfCanvasUpdater = OutOfCanvasUpdater;
