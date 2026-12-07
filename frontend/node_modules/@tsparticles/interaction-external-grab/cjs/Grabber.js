"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Grabber = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Grab_js_1 = require("./Options/Classes/Grab.js");
const Utils_js_1 = require("./Utils.js");
const grabMode = "grab", minDistance = 0, minOpacity = 0;
class Grabber extends plugin_interactivity_1.ExternalInteractorBase {
    #maxDistance;
    #pluginManager;
    constructor(pluginManager, container) {
        super(container);
        this.#pluginManager = pluginManager;
        this.#maxDistance = 0;
    }
    get maxDistance() {
        return this.#maxDistance;
    }
    clear() {
    }
    init() {
        const container = this.container, grab = container.actualOptions.interactivity?.modes.grab;
        if (!grab) {
            return;
        }
        this.#maxDistance = grab.distance;
        container.retina.grabModeDistance = grab.distance * container.retina.pixelRatio;
    }
    interact(interactivityData) {
        const container = this.container, options = container.actualOptions, interactivity = options.interactivity;
        if (!interactivity?.modes.grab ||
            !interactivity.events.onHover.enable ||
            interactivityData.status !== plugin_interactivity_1.mouseMoveEvent) {
            return;
        }
        const mousePos = interactivityData.mouse.position;
        if (!mousePos) {
            return;
        }
        const distance = container.retina.grabModeDistance;
        if (!distance || distance < minDistance) {
            return;
        }
        const query = container.particles.grid.queryCircle(mousePos, distance, p => this.isEnabled(interactivityData, p));
        for (const particle of query) {
            const pos = particle.getPosition(), pointDistance = (0, engine_1.getDistance)(pos, mousePos);
            if (pointDistance > distance) {
                continue;
            }
            const grabLineOptions = interactivity.modes.grab.links, lineOpacity = grabLineOptions.opacity, opacityLine = lineOpacity - (pointDistance * lineOpacity) / distance;
            if (opacityLine <= minOpacity) {
                continue;
            }
            const optColor = grabLineOptions.color ?? particle.options.links?.color;
            if (!container.particles.grabLineColor && optColor) {
                const linksOptions = interactivity.modes.grab.links;
                container.particles.grabLineColor = (0, engine_1.getLinkRandomColor)(this.#pluginManager, optColor, linksOptions.blink, linksOptions.consent);
            }
            const colorLine = (0, engine_1.getLinkColor)(particle, undefined, container.particles.grabLineColor, container.hdr);
            if (!colorLine) {
                continue;
            }
            (0, Utils_js_1.drawGrab)(container, particle, colorLine, opacityLine, mousePos);
        }
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, mouse = interactivityData.mouse, events = (particle?.interactivity ?? container.actualOptions.interactivity)?.events;
        return !!events?.onHover.enable && !!mouse.position && (0, engine_1.isInArray)(grabMode, events.onHover.mode);
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "grab", Grab_js_1.Grab, ...sources);
    }
    reset() {
    }
}
exports.Grabber = Grabber;
