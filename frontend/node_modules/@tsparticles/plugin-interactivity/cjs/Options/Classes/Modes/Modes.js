"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Modes = void 0;
const engine_1 = require("@tsparticles/engine");
class Modes {
    #container;
    constructor(container) {
        this.#container = container;
    }
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        if (!this.#container) {
            return;
        }
        const interactors = this.#container.interactionManager?.interactors ?? [];
        for (const interactor of interactors) {
            if (!interactor.loadModeOptions) {
                continue;
            }
            interactor.loadModeOptions(this, data);
        }
    }
}
exports.Modes = Modes;
