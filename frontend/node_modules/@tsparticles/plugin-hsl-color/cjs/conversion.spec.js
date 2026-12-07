"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const HslColorManager_js_1 = require("./HslColorManager.js");
(0, vitest_1.describe)("HslColorManager", () => {
    const manager = new HslColorManager_js_1.HslColorManager(), testCases = [
        { name: "red", input: { h: 0, s: 100, l: 50 }, expected: { r: 255, g: 0, b: 0 } },
        { name: "green", input: { h: 120, s: 100, l: 50 }, expected: { r: 0, g: 255, b: 0 } },
        { name: "blue", input: { h: 240, s: 100, l: 50 }, expected: { r: 0, g: 0, b: 255 } },
        { name: "yellow", input: { h: 60, s: 100, l: 50 }, expected: { r: 255, g: 255, b: 0 } },
        { name: "cyan", input: { h: 180, s: 100, l: 50 }, expected: { r: 0, g: 255, b: 255 } },
        { name: "magenta", input: { h: 300, s: 100, l: 50 }, expected: { r: 255, g: 0, b: 255 } },
        { name: "white", input: { h: 0, s: 0, l: 100 }, expected: { r: 255, g: 255, b: 255 } },
        { name: "black", input: { h: 0, s: 0, l: 0 }, expected: { r: 0, g: 0, b: 0 } },
    ];
    for (const { name, input, expected } of testCases) {
        (0, vitest_1.it)(`should convert HSL(${input.h},${input.s}%,${input.l}%) to ${name}`, () => {
            const result = manager.handleColor({ value: input });
            (0, vitest_1.expect)(result).toMatchObject(expected);
        });
    }
});
