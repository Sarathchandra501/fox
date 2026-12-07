"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlendPluginInstance = void 0;
const engine_1 = require("@tsparticles/engine");
class BlendPluginInstance {
    layer = engine_1.DrawLayer.CanvasSetup;
    #container;
    #defaultCompositeValue;
    constructor(container) {
        this.#container = container;
    }
    drawParticleCleanup(context, particle) {
        if (!particle.options.blend?.enable) {
            return;
        }
        context.globalCompositeOperation = particle.originalBlendMode ?? engine_1.defaultCompositeValue;
        particle.originalBlendMode = undefined;
    }
    drawParticleSetup(context, particle) {
        if (!particle.options.blend?.enable) {
            return;
        }
        particle.originalBlendMode = context.globalCompositeOperation;
        context.globalCompositeOperation = particle.options.blend.mode;
    }
    drawSettingsCleanup(context) {
        if (!this.#defaultCompositeValue) {
            return;
        }
        context.globalCompositeOperation = this.#defaultCompositeValue;
    }
    drawSettingsSetup(context) {
        const previousComposite = context.globalCompositeOperation, blend = this.#container.actualOptions.blend;
        this.#defaultCompositeValue = previousComposite;
        context.globalCompositeOperation = blend?.enable ? blend.mode : previousComposite;
    }
}
exports.BlendPluginInstance = BlendPluginInstance;
