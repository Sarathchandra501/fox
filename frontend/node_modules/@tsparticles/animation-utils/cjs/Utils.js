"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initParticleNumericAnimationValue = initParticleNumericAnimationValue;
exports.updateAnimation = updateAnimation;
const engine_1 = require("@tsparticles/engine");
function checkDestroy(particle, destroyType, value, minValue, maxValue) {
    switch (destroyType) {
        case engine_1.DestroyType.max:
            if (value >= maxValue) {
                particle.destroy();
            }
            break;
        case engine_1.DestroyType.min:
            if (value <= minValue) {
                particle.destroy();
            }
            break;
        default:
            break;
    }
}
function initParticleNumericAnimationValue(options, pxRatio) {
    const valueRange = options.value, animationOptions = options.animation, res = {
        delayTime: (0, engine_1.getRangeValue)(animationOptions.delay) * engine_1.millisecondsToSeconds,
        enable: animationOptions.enable,
        value: (0, engine_1.getRangeValue)(options.value) * pxRatio,
        max: (0, engine_1.getRangeMax)(valueRange) * pxRatio,
        min: (0, engine_1.getRangeMin)(valueRange) * pxRatio,
        loops: 0,
        maxLoops: (0, engine_1.getRangeValue)(animationOptions.count),
        time: 0,
    }, decayOffset = 1;
    if (animationOptions.enable) {
        res.decay = decayOffset - (0, engine_1.getRangeValue)(animationOptions.decay);
        switch (animationOptions.mode) {
            case engine_1.AnimationMode.increase:
                res.status = engine_1.AnimationStatus.increasing;
                break;
            case engine_1.AnimationMode.decrease:
                res.status = engine_1.AnimationStatus.decreasing;
                break;
            case engine_1.AnimationMode.random:
                res.status = (0, engine_1.getRandom)() >= engine_1.half ? engine_1.AnimationStatus.increasing : engine_1.AnimationStatus.decreasing;
                break;
            default:
                break;
        }
        const autoStatus = animationOptions.mode === engine_1.AnimationMode.auto;
        switch (animationOptions.startValue) {
            case engine_1.StartValueType.min:
                res.value = res.min;
                if (autoStatus) {
                    res.status = engine_1.AnimationStatus.increasing;
                }
                break;
            case engine_1.StartValueType.max:
                res.value = res.max;
                if (autoStatus) {
                    res.status = engine_1.AnimationStatus.decreasing;
                }
                break;
            case engine_1.StartValueType.random:
            default:
                res.value = (0, engine_1.randomInRangeValue)(res);
                if (autoStatus) {
                    res.status = (0, engine_1.getRandom)() >= engine_1.half ? engine_1.AnimationStatus.increasing : engine_1.AnimationStatus.decreasing;
                }
                break;
        }
    }
    res.initialValue = res.value;
    return res;
}
function updateAnimation(particle, data, changeDirection, destroyType, delta) {
    const minLoops = 0, minDelay = 0, identity = 1, minVelocity = 0, minDecay = 1;
    if (particle.destroyed ||
        !data.enable ||
        ((data.maxLoops ?? minLoops) > minLoops && (data.loops ?? minLoops) > (data.maxLoops ?? minLoops))) {
        return;
    }
    const velocity = (data.velocity ?? minVelocity) * delta.factor, minValue = data.min, maxValue = data.max, decay = data.decay ?? minDecay;
    data.time ??= 0;
    const delayTime = data.delayTime ?? minDelay;
    if (delayTime > minDelay && data.time < delayTime) {
        data.time += delta.value;
        if (data.time < delayTime) {
            return;
        }
    }
    switch (data.status) {
        case engine_1.AnimationStatus.increasing:
            data.value += velocity;
            break;
        case engine_1.AnimationStatus.decreasing:
            data.value -= velocity;
            break;
        default:
            break;
    }
    if (data.velocity && decay !== identity) {
        data.velocity *= decay;
    }
    switch (data.status) {
        case engine_1.AnimationStatus.increasing:
            if (data.value >= maxValue) {
                if (changeDirection) {
                    data.status = engine_1.AnimationStatus.decreasing;
                }
                else {
                    data.value -= maxValue;
                }
                data.loops ??= minLoops;
                data.loops++;
            }
            break;
        case engine_1.AnimationStatus.decreasing:
            if (data.value <= minValue) {
                if (changeDirection) {
                    data.status = engine_1.AnimationStatus.increasing;
                }
                else {
                    data.value += maxValue;
                }
                data.loops ??= minLoops;
                data.loops++;
            }
            break;
        default:
            break;
    }
    checkDestroy(particle, destroyType, data.value, minValue, maxValue);
    if (!particle.destroyed) {
        data.value = (0, engine_1.clamp)(data.value, minValue, maxValue);
    }
}
