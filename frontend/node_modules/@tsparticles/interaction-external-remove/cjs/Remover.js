"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Remover = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Remove_js_1 = require("./Options/Classes/Remove.js");
const removeMode = "remove";
class Remover extends plugin_interactivity_1.ExternalInteractorBase {
    handleClickMode;
    maxDistance = 0;
    constructor(container) {
        super(container);
        this.handleClickMode = (mode) => {
            const container = this.container, options = container.actualOptions;
            if (!options.interactivity?.modes.remove || mode !== removeMode) {
                return;
            }
            const removeNb = (0, engine_1.getRangeValue)(options.interactivity.modes.remove.quantity);
            for (let i = 0; i < removeNb; i++) {
                container.particles.get(i)?.destroy();
            }
        };
    }
    clear() {
    }
    init() {
    }
    interact() {
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, options = container.actualOptions, mouse = interactivityData.mouse, events = (particle?.interactivity ?? options.interactivity)?.events;
        return !!events && mouse.clicking && mouse.inside && !!mouse.position && (0, engine_1.isInArray)(removeMode, events.onClick.mode);
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "remove", Remove_js_1.Remove, ...sources);
    }
    reset() {
    }
}
exports.Remover = Remover;
