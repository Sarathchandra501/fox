"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParticlesDensity = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const OptionsUtils_js_1 = require("../../../../Utils/OptionsUtils.js");
class ParticlesDensity extends OptionLoader_js_1.OptionLoader {
    enable = false;
    height = 1080;
    width = 1920;
    doLoad(data) {
        (0, OptionsUtils_js_1.loadProperty)(this, "enable", data.enable);
        (0, OptionsUtils_js_1.loadProperty)(this, "width", data.width);
        (0, OptionsUtils_js_1.loadProperty)(this, "height", data.height);
    }
}
exports.ParticlesDensity = ParticlesDensity;
