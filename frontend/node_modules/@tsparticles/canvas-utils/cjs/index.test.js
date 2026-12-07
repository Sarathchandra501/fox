"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("./index.js");
const vitest_1 = require("vitest");
function mockContext() {
    const calls = [];
    return {
        calls,
        beginPath: () => {
            calls.push(["beginPath"]);
        },
        clearRect: (x, y, w, h) => {
            calls.push(["clearRect", x, y, w, h]);
        },
        closePath: () => {
            calls.push(["closePath"]);
        },
        getImageData: (_x, _y, w, h) => ({
            data: new Uint8ClampedArray(w * h * 4).fill(255),
        }),
        lineTo: (x, y) => {
            calls.push(["lineTo", x, y]);
        },
        moveTo: (x, y) => {
            calls.push(["moveTo", x, y]);
        },
    };
}
(0, vitest_1.describe)("canvas-utils", () => {
    (0, vitest_1.it)("drawLine records a closed path", () => {
        const context = mockContext();
        (0, index_js_1.drawLine)(context, { x: 1, y: 2 }, { x: 3, y: 4 });
        (0, vitest_1.expect)(context.calls).to.deep.equal([["beginPath"], ["moveTo", 1, 2], ["lineTo", 3, 4], ["closePath"]]);
    });
    (0, vitest_1.it)("getCanvasImageData decodes pixels and clears the canvas", () => {
        const context = mockContext(), res = (0, index_js_1.getCanvasImageData)(context, { width: 2, height: 1 }, 4, true);
        (0, vitest_1.expect)(res.width).to.equal(2);
        (0, vitest_1.expect)(res.height).to.equal(1);
        (0, vitest_1.expect)(res.pixels[0]?.[0]).to.deep.equal({ r: 255, g: 255, b: 255, a: 1 });
        (0, vitest_1.expect)(context.calls.some(call => call[0] === "clearRect")).to.be.true;
    });
});
