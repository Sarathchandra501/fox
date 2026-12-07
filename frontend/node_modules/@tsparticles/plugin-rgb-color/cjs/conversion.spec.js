"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const RgbColorManager_js_1 = require("./RgbColorManager.js");
(0, vitest_1.describe)("RgbColorManager", () => {
    const manager = new RgbColorManager_js_1.RgbColorManager(), testCases = [
        { name: "red", input: { r: 255, g: 0, b: 0 }, expected: { r: 255, g: 0, b: 0 } },
        { name: "green", input: { r: 0, g: 255, b: 0 }, expected: { r: 0, g: 255, b: 0 } },
        { name: "blue", input: { r: 0, g: 0, b: 255 }, expected: { r: 0, g: 0, b: 255 } },
        { name: "yellow", input: { r: 255, g: 255, b: 0 }, expected: { r: 255, g: 255, b: 0 } },
        { name: "cyan", input: { r: 0, g: 255, b: 255 }, expected: { r: 0, g: 255, b: 255 } },
        { name: "magenta", input: { r: 255, g: 0, b: 255 }, expected: { r: 255, g: 0, b: 255 } },
        { name: "white", input: { r: 255, g: 255, b: 255 }, expected: { r: 255, g: 255, b: 255 } },
        { name: "black", input: { r: 0, g: 0, b: 0 }, expected: { r: 0, g: 0, b: 0 } },
    ];
    for (const { name, input, expected } of testCases) {
        (0, vitest_1.it)(`should convert RGB(${input.r},${input.g},${input.b}) to ${name}`, () => {
            const result = manager.handleColor({ value: input });
            (0, vitest_1.expect)(result).toMatchObject(expected);
        });
    }
});
