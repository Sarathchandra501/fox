"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const HexColorManager_js_1 = require("./HexColorManager.js");
(0, vitest_1.describe)("HexColorManager", () => {
    const manager = new HexColorManager_js_1.HexColorManager(), testCases = [
        { name: "red", input: "#ff0000", expected: { r: 255, g: 0, b: 0 } },
        { name: "green", input: "#00ff00", expected: { r: 0, g: 255, b: 0 } },
        { name: "blue", input: "#0000ff", expected: { r: 0, g: 0, b: 255 } },
        { name: "yellow", input: "#ffff00", expected: { r: 255, g: 255, b: 0 } },
        { name: "cyan", input: "#00ffff", expected: { r: 0, g: 255, b: 255 } },
        { name: "magenta", input: "#ff00ff", expected: { r: 255, g: 0, b: 255 } },
        { name: "white", input: "#ffffff", expected: { r: 255, g: 255, b: 255 } },
        { name: "black", input: "#000000", expected: { r: 0, g: 0, b: 0 } },
    ];
    for (const { name, input, expected } of testCases) {
        (0, vitest_1.it)(`should convert "${input}" to ${name}`, () => {
            const result = manager.handleColor({ value: input });
            (0, vitest_1.expect)(result).toMatchObject(expected);
        });
    }
    (0, vitest_1.it)("should return undefined for invalid input", () => {
        (0, vitest_1.expect)(manager.handleColor({ value: "invalid" })).toBeUndefined();
    });
});
