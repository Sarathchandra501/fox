"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MoveCenter = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const PixelMode_js_1 = require("../../../../Enums/Modes/PixelMode.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class MoveCenter extends OptionLoader_js_1.OptionLoader {
    mode = PixelMode_js_1.PixelMode.percent;
    radius = 0;
    x = 50;
    y = 50;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadProperty)(this, "x", data.x);
        (0, OptionsUtils_js_1.loadProperty)(this, "y", data.y);
        (0, OptionsUtils_js_1.loadProperty)(this, "mode", data.mode);
        (0, OptionsUtils_js_1.loadProperty)(this, "radius", data.radius);
    }
}
exports.MoveCenter = MoveCenter;
