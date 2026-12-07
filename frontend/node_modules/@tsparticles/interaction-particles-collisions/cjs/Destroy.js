"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.destroy = destroy;
const Bounce_js_1 = require("./Bounce.js");
function destroy(p1, p2) {
    if (!p1.unbreakable && !p2.unbreakable) {
        (0, Bounce_js_1.bounce)(p1, p2);
    }
    const p1Radius = p1.getRadius(), p2Radius = p2.getRadius();
    if (!p1Radius && p2Radius) {
        p1.destroy();
    }
    else if (p1Radius && !p2Radius) {
        p2.destroy();
    }
    else if (p1Radius && p2Radius) {
        const deleteP = p1.getRadius() >= p2.getRadius() ? p2 : p1;
        deleteP.destroy();
    }
}
