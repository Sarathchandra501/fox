"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlendPlugin = void 0;
const Blend_js_1 = require("./Options/Classes/Blend.js");
function hasEnabledBlend(particleOptions) {
    if (!particleOptions || typeof particleOptions !== "object" || !("blend" in particleOptions)) {
        return false;
    }
    const blend = particleOptions.blend;
    return !!blend && typeof blend === "object" && "enable" in blend && !!blend.enable;
}
class BlendPlugin {
    id = "blend";
    async getPlugin(container) {
        const { BlendPluginInstance } = await import("./BlendPluginInstance.js");
        return new BlendPluginInstance(container);
    }
    loadOptions(_container, options, source) {
        if (!this.needsPlugin(options) && !this.needsPlugin(source)) {
            return;
        }
        let blendOptions = options.blend;
        if (!blendOptions?.load) {
            options.blend = blendOptions = new Blend_js_1.Blend();
        }
        blendOptions.load(source?.blend);
    }
    loadParticlesOptions(_container, options, source) {
        options.blend ??= new Blend_js_1.Blend();
        options.blend.load(source?.blend);
    }
    needsPlugin(options) {
        if (options?.blend?.enable ||
            options?.particles?.blend?.enable ||
            Object.values(options?.particles?.groups ?? {}).some(hasEnabledBlend)) {
            return true;
        }
        const emitters = options?.["emitters"];
        let emitterList = [];
        if (Array.isArray(emitters)) {
            emitterList = emitters;
        }
        else if (emitters) {
            emitterList = [emitters];
        }
        return emitterList.some(emitter => {
            if (!emitter || typeof emitter !== "object" || !("particles" in emitter)) {
                return false;
            }
            const particles = emitter.particles;
            return Array.isArray(particles) ? particles.some(hasEnabledBlend) : hasEnabledBlend(particles);
        });
    }
}
exports.BlendPlugin = BlendPlugin;
