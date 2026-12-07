"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RotateUpdater = void 0;
const engine_1 = require("@tsparticles/engine");
const Rotate_js_1 = require("./Options/Classes/Rotate.js");
const animation_utils_1 = require("@tsparticles/animation-utils");
const doublePIDeg = 360;
class RotateUpdater {
    #container;
    constructor(container) {
        this.#container = container;
    }
    init(particle) {
        const rotateOptions = particle.options.rotate;
        if (!rotateOptions) {
            return;
        }
        particle.rotate = {
            enable: rotateOptions.animation.enable,
            value: (0, engine_1.degToRad)((0, engine_1.getRangeValue)(rotateOptions.value)),
            min: 0,
            max: engine_1.doublePI,
        };
        particle.pathRotation = rotateOptions.path;
        let rotateDirection = rotateOptions.direction;
        if (rotateDirection === engine_1.RotateDirection.random) {
            const index = Math.floor((0, engine_1.getRandom)() * engine_1.double);
            rotateDirection = index > engine_1.minIndex ? engine_1.RotateDirection.counterClockwise : engine_1.RotateDirection.clockwise;
        }
        switch (rotateDirection) {
            case engine_1.RotateDirection.counterClockwise:
            case "counterClockwise":
                particle.rotate.status = engine_1.AnimationStatus.decreasing;
                break;
            case engine_1.RotateDirection.clockwise:
                particle.rotate.status = engine_1.AnimationStatus.increasing;
                break;
            default:
                break;
        }
        const rotateAnimation = rotateOptions.animation;
        if (rotateAnimation.enable) {
            particle.rotate.decay = engine_1.identity - (0, engine_1.getRangeValue)(rotateAnimation.decay);
            particle.rotate.velocity =
                ((0, engine_1.getRangeValue)(rotateAnimation.speed) / doublePIDeg) * this.#container.retina.reduceFactor;
            if (!rotateAnimation.sync) {
                particle.rotate.velocity *= (0, engine_1.getRandom)();
            }
        }
        particle.rotation = particle.rotate.value;
    }
    isEnabled(particle) {
        const rotate = particle.options.rotate;
        if (!rotate) {
            return false;
        }
        return !particle.destroyed && !particle.spawning && (!!rotate.value || rotate.animation.enable || rotate.path);
    }
    loadOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "rotate", Rotate_js_1.Rotate, ...sources);
    }
    update(particle, delta) {
        if (!this.isEnabled(particle)) {
            return;
        }
        particle.isRotating = !!particle.rotate;
        if (!particle.rotate) {
            return;
        }
        (0, animation_utils_1.updateAnimation)(particle, particle.rotate, false, engine_1.DestroyType.none, delta);
        particle.rotation = particle.rotate.value;
    }
}
exports.RotateUpdater = RotateUpdater;
