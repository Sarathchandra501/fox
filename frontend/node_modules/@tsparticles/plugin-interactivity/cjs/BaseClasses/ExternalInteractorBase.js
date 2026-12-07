"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExternalInteractorBase = void 0;
const InteractorType_js_1 = require("../Enums/InteractorType.js");
class ExternalInteractorBase {
    type = InteractorType_js_1.InteractorType.external;
    container;
    constructor(container) {
        this.container = container;
    }
}
exports.ExternalInteractorBase = ExternalInteractorBase;
