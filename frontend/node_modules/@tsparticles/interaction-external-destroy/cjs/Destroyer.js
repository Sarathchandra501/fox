"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Destroyer = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Utils_js_1 = require("./Utils.js");
const Destroy_js_1 = require("./Options/Classes/Destroy.js");
const destroyMode = "destroy";
class Destroyer extends plugin_interactivity_1.ExternalInteractorBase {
    #maxDistance;
    constructor(container) {
        super(container);
        this.#maxDistance = 0;
    }
    get maxDistance() {
        return this.#maxDistance;
    }
    clear() {
    }
    init() {
        const container = this.container, destroy = container.actualOptions.interactivity?.modes.destroy;
        if (!destroy) {
            return;
        }
        this.#maxDistance = destroy.distance;
        container.retina.destroyModeDistance = destroy.distance * container.retina.pixelRatio;
    }
    interact(interactivityData) {
        const container = this.container, options = container.actualOptions, events = options.interactivity?.events, mouseMoveStatus = interactivityData.status === plugin_interactivity_1.mouseMoveEvent;
        if (!events) {
            return;
        }
        const hoverEnabled = events.onHover.enable, hoverMode = events.onHover.mode, divs = events.onDiv;
        if (mouseMoveStatus && hoverEnabled && (0, engine_1.isInArray)(destroyMode, hoverMode)) {
            (0, Utils_js_1.mouseDestroy)(this.container, interactivityData);
        }
        else {
            (0, Utils_js_1.divDestroy)(this.container, divs, destroyMode);
        }
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, options = container.actualOptions, mouse = interactivityData.mouse, events = (particle?.interactivity ?? options.interactivity)?.events;
        if (!events) {
            return false;
        }
        const divs = events.onDiv;
        return ((!!mouse.position && events.onHover.enable && (0, engine_1.isInArray)(destroyMode, events.onHover.mode)) ||
            (0, plugin_interactivity_1.isDivModeEnabled)(destroyMode, divs));
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "destroy", Destroy_js_1.Destroy, ...sources);
    }
    reset() {
    }
}
exports.Destroyer = Destroyer;
