"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpacityUpdater = void 0;
const engine_1 = require("@tsparticles/engine");
const animation_utils_1 = require("@tsparticles/animation-utils");
const Opacity_js_1 = require("./Options/Classes/Opacity.js");
class OpacityUpdater {
    #container;
    constructor(container) {
        this.#container = container;
    }
    init(particle) {
        const opacityOptions = particle.options.opacity, pxRatio = 1;
        if (!opacityOptions) {
            return;
        }
        particle.opacity = (0, animation_utils_1.initParticleNumericAnimationValue)(opacityOptions, pxRatio);
        const opacityAnimation = opacityOptions.animation;
        if (opacityAnimation.enable) {
            particle.opacity.velocity =
                ((0, engine_1.getRangeValue)(opacityAnimation.speed) / engine_1.percentDenominator) * this.#container.retina.reduceFactor;
            if (!opacityAnimation.sync) {
                particle.opacity.velocity *= (0, engine_1.getRandom)();
            }
        }
    }
    isEnabled(particle) {
        const none = 0;
        return (!particle.destroyed &&
            !particle.spawning &&
            !!particle.opacity &&
            particle.opacity.enable &&
            ((particle.opacity.maxLoops ?? none) <= none ||
                ((particle.opacity.maxLoops ?? none) > none &&
                    (particle.opacity.loops ?? none) < (particle.opacity.maxLoops ?? none))));
    }
    loadOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "opacity", Opacity_js_1.Opacity, ...sources);
    }
    reset(particle) {
        if (!particle.opacity) {
            return;
        }
        particle.opacity.time = 0;
        particle.opacity.loops = 0;
    }
    update(particle, delta) {
        if (!this.isEnabled(particle) || !particle.opacity || !particle.options.opacity) {
            return;
        }
        (0, animation_utils_1.updateAnimation)(particle, particle.opacity, true, particle.options.opacity.animation.destroy, delta);
    }
}
exports.OpacityUpdater = OpacityUpdater;
