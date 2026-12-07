"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const easingsFunctions_js_1 = require("./easingsFunctions.js");
const vitest_1 = require("vitest");
(0, vitest_1.describe)("easing quad", () => {
    (0, vitest_1.it)("exposes the in/out/in-out variants", () => {
        (0, vitest_1.expect)(easingsFunctions_js_1.easingsFunctions.size).to.equal(3);
    });
    (0, vitest_1.it)("returns deterministic, finite values across the curve", () => {
        const samples = [0, 0.25, 0.5, 0.75, 1];
        for (const [key, fn] of easingsFunctions_js_1.easingsFunctions) {
            for (const x of samples) {
                const value = fn(x);
                (0, vitest_1.expect)(Number.isFinite(value), key + "(" + x + ") not finite").to.be.true;
                (0, vitest_1.expect)(fn(x), key + "(" + x + ") not deterministic").to.equal(value);
            }
        }
    });
    (0, vitest_1.it)("anchors the end value at 1", () => {
        for (const [, fn] of easingsFunctions_js_1.easingsFunctions) {
            (0, vitest_1.expect)(fn(1)).to.be.closeTo(1, 1e-9);
        }
    });
});
