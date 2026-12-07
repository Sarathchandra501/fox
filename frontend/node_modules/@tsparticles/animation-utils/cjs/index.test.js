"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const engine_1 = require("@tsparticles/engine");
const index_js_1 = require("./index.js");
const vitest_1 = require("vitest");
function createParticle() {
    return { destroyed: false, destroy: () => { } };
}
(0, vitest_1.describe)("animation-utils", () => {
    (0, vitest_1.it)("initParticleNumericAnimationValue resolves range and animation state", () => {
        const res = (0, index_js_1.initParticleNumericAnimationValue)({
            value: 5,
            animation: {
                enable: true,
                mode: "increase",
                startValue: "min",
                speed: 1,
                decay: 0,
                delay: 0,
                count: 0,
                sync: true,
            },
        }, 2);
        (0, vitest_1.expect)(res.min).to.equal(10);
        (0, vitest_1.expect)(res.max).to.equal(10);
        (0, vitest_1.expect)(res.value).to.equal(10);
        (0, vitest_1.expect)(res.enable).to.be.true;
        (0, vitest_1.expect)(res.status).to.equal(engine_1.AnimationStatus.increasing);
        (0, vitest_1.expect)(res.initialValue).to.equal(10);
    });
    (0, vitest_1.it)("updateAnimation advances increasing values by velocity * factor", () => {
        const data = {
            enable: true,
            value: 10,
            min: 0,
            max: 100,
            status: engine_1.AnimationStatus.increasing,
            velocity: 2,
            loops: 0,
            maxLoops: 5,
            time: 0,
        }, particle = createParticle();
        (0, index_js_1.updateAnimation)(particle, data, true, engine_1.DestroyType.none, { value: 16, factor: 0.5 });
        (0, vitest_1.expect)(data.value).to.equal(11);
        (0, vitest_1.expect)(data.status).to.equal(engine_1.AnimationStatus.increasing);
    });
    (0, vitest_1.it)("updateAnimation flips direction at bounds when changeDirection is true", () => {
        const data = {
            enable: true,
            value: 99,
            min: 0,
            max: 100,
            status: engine_1.AnimationStatus.increasing,
            velocity: 10,
            loops: 0,
            time: 0,
        }, particle = createParticle();
        (0, index_js_1.updateAnimation)(particle, data, true, engine_1.DestroyType.none, { value: 16, factor: 1 });
        (0, vitest_1.expect)(data.status).to.equal(engine_1.AnimationStatus.decreasing);
        (0, vitest_1.expect)(data.value).to.equal(100);
        (0, vitest_1.expect)(data.loops).to.equal(1);
    });
    (0, vitest_1.it)("updateAnimation does nothing when disabled", () => {
        const data = {
            enable: false,
            value: 5,
            min: 0,
            max: 10,
            status: engine_1.AnimationStatus.increasing,
            velocity: 1,
        }, particle = createParticle();
        (0, index_js_1.updateAnimation)(particle, data, true, engine_1.DestroyType.none, { value: 16, factor: 1 });
        (0, vitest_1.expect)(data.value).to.equal(5);
    });
});
