"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bouncer = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Utils_js_1 = require("./Utils.js");
const Bounce_js_1 = require("./Options/Classes/Bounce.js");
const bounceMode = "bounce";
class Bouncer extends plugin_interactivity_1.ExternalInteractorBase {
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
        const container = this.container, bounce = container.actualOptions.interactivity?.modes.bounce;
        if (!bounce) {
            return;
        }
        this.#maxDistance = bounce.distance;
        container.retina.bounceModeDistance = bounce.distance * container.retina.pixelRatio;
    }
    interact(interactivityData) {
        const container = this.container, options = container.actualOptions, events = options.interactivity?.events, mouseMoveStatus = interactivityData.status === plugin_interactivity_1.mouseMoveEvent;
        if (!events) {
            return;
        }
        const hoverEnabled = events.onHover.enable, hoverMode = events.onHover.mode, divs = events.onDiv;
        if (mouseMoveStatus && hoverEnabled && (0, engine_1.isInArray)(bounceMode, hoverMode)) {
            (0, Utils_js_1.mouseBounce)(this.container, interactivityData, p => this.isEnabled(interactivityData, p));
        }
        else {
            (0, Utils_js_1.divBounce)(this.container, divs, bounceMode, p => this.isEnabled(interactivityData, p));
        }
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, options = container.actualOptions, mouse = interactivityData.mouse, events = (particle?.interactivity ?? options.interactivity)?.events;
        if (!events) {
            return false;
        }
        const divs = events.onDiv;
        return ((!!mouse.position && events.onHover.enable && (0, engine_1.isInArray)(bounceMode, events.onHover.mode)) ||
            (0, plugin_interactivity_1.isDivModeEnabled)(bounceMode, divs));
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "bounce", Bounce_js_1.Bounce, ...sources);
    }
    reset() {
    }
}
exports.Bouncer = Bouncer;
