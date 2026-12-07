"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Pauser = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const pauseMode = "pause";
class Pauser extends plugin_interactivity_1.ExternalInteractorBase {
    handleClickMode;
    maxDistance = 0;
    constructor(container) {
        super(container);
        this.handleClickMode = (mode) => {
            if (mode !== pauseMode) {
                return;
            }
            const container = this.container;
            if (container.animationStatus) {
                container.pause();
            }
            else {
                container.play();
            }
        };
    }
    clear() {
    }
    init() {
    }
    interact() {
    }
    isEnabled(_interactivityData, particle) {
        const container = this.container, options = container.actualOptions, events = (particle?.interactivity ?? options.interactivity)?.events;
        return !!events && (0, engine_1.isInArray)(pauseMode, events.onClick.mode);
    }
    reset() {
    }
}
exports.Pauser = Pauser;
