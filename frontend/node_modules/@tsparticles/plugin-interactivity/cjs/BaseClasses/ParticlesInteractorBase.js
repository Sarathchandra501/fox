"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParticlesInteractorBase = void 0;
const InteractorType_js_1 = require("../Enums/InteractorType.js");
class ParticlesInteractorBase {
    type = InteractorType_js_1.InteractorType.particles;
    container;
    constructor(container) {
        this.container = container;
    }
}
exports.ParticlesInteractorBase = ParticlesInteractorBase;
