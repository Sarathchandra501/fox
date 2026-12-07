"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SizeUpdater = void 0;
const engine_1 = require("@tsparticles/engine");
const animation_utils_1 = require("@tsparticles/animation-utils");
const Size_js_1 = require("./Options/Classes/Size.js");
const minLoops = 0;
class SizeUpdater {
    #container;
    constructor(container) {
        this.#container = container;
    }
    init(particle) {
        const container = this.#container, sizeOptions = particle.options.size;
        if (!sizeOptions) {
            return;
        }
        const sizeAnimation = sizeOptions.animation;
        if (!sizeAnimation.enable) {
            return;
        }
        particle.size.velocity = (particle.retina.sizeAnimationSpeed / engine_1.percentDenominator) * container.retina.reduceFactor;
        if (sizeAnimation.sync) {
            return;
        }
        particle.size.velocity *= (0, engine_1.getRandom)();
    }
    isEnabled(particle) {
        return (!particle.destroyed &&
            !particle.spawning &&
            particle.size.enable &&
            ((particle.size.maxLoops ?? minLoops) <= minLoops ||
                ((particle.size.maxLoops ?? minLoops) > minLoops &&
                    (particle.size.loops ?? minLoops) < (particle.size.maxLoops ?? minLoops))));
    }
    loadOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "size", Size_js_1.Size, ...sources);
    }
    preInit(particle) {
        const pxRatio = this.#container.retina.pixelRatio, options = particle.options, sizeOptions = options.size;
        if (!sizeOptions) {
            return;
        }
        particle.size = (0, animation_utils_1.initParticleNumericAnimationValue)(sizeOptions, pxRatio);
        particle.retina.sizeAnimationSpeed = (0, engine_1.getRangeValue)(sizeOptions.animation.speed) * pxRatio;
    }
    reset(particle) {
        particle.size.time = 0;
        particle.size.loops = 0;
    }
    update(particle, delta) {
        if (!this.isEnabled(particle) || !particle.options.size) {
            return;
        }
        (0, animation_utils_1.updateAnimation)(particle, particle.size, true, particle.options.size.animation.destroy, delta);
    }
}
exports.SizeUpdater = SizeUpdater;
