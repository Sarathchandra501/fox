"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TriangleDrawer = void 0;
const PolygonDrawerBase_js_1 = require("./PolygonDrawerBase.js");
const sides = 3, yFactor = 2.66, sidesFactor = 3;
class TriangleDrawer extends PolygonDrawerBase_js_1.PolygonDrawerBase {
    getSidesCount() {
        return sides;
    }
    getSidesData(_particle, radius) {
        return {
            count: {
                denominator: 1,
                numerator: sides,
            },
            length: (radius * yFactor) / (sides / sidesFactor),
        };
    }
}
exports.TriangleDrawer = TriangleDrawer;
