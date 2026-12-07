"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PolygonDrawer = void 0;
const PolygonDrawerBase_js_1 = require("./PolygonDrawerBase.js");
const yFactor = 2.66, sidesFactor = 3;
class PolygonDrawer extends PolygonDrawerBase_js_1.PolygonDrawerBase {
    getSidesData(particle, radius) {
        const { sides } = particle;
        return {
            count: {
                denominator: 1,
                numerator: sides,
            },
            length: (radius * yFactor) / (sides / sidesFactor),
        };
    }
}
exports.PolygonDrawer = PolygonDrawer;
