"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Pusher = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Push_js_1 = require("./Options/Classes/Push.js");
const pushMode = "push", minQuantity = 0;
class Pusher extends plugin_interactivity_1.ExternalInteractorBase {
    handleClickMode;
    maxDistance = 0;
    constructor(container) {
        super(container);
        this.handleClickMode = (mode, interactivityData) => {
            if (mode !== pushMode) {
                return;
            }
            const container = this.container, options = container.actualOptions, pushOptions = options.interactivity?.modes.push;
            if (!pushOptions) {
                return;
            }
            const quantity = (0, engine_1.getRangeValue)(pushOptions.quantity);
            if (quantity <= minQuantity) {
                return;
            }
            const group = (0, engine_1.itemFromArray)([undefined, ...pushOptions.groups]), groupOptions = group !== undefined ? container.actualOptions.particles.groups[group] : undefined, particlesOptions = (0, engine_1.itemFromSingleOrMultiple)(pushOptions.particles), overrideOptions = (0, engine_1.deepExtend)(groupOptions, particlesOptions);
            container.particles.push(quantity, interactivityData.mouse.position, overrideOptions, group);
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
        return !!events && mouse.clicking && mouse.inside && !!mouse.position && (0, engine_1.isInArray)(pushMode, events.onClick.mode);
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "push", Push_js_1.Push, ...sources);
    }
    reset() {
    }
}
exports.Pusher = Pusher;
