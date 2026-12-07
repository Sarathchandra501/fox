"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParticlesBounce = void 0;
const OptionLoader_js_1 = require("../../../../Utils/OptionLoader.js");
const ParticlesBounceFactor_js_1 = require("./ParticlesBounceFactor.js");
class ParticlesBounce extends OptionLoader_js_1.OptionLoader {
    horizontal = new ParticlesBounceFactor_js_1.ParticlesBounceFactor();
    vertical = new ParticlesBounceFactor_js_1.ParticlesBounceFactor();
    doLoad(data) {
        this.horizontal.load(data.horizontal);
        this.vertical.load(data.vertical);
    }
}
exports.ParticlesBounce = ParticlesBounce;
