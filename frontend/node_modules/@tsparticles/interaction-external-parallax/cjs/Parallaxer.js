"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Parallaxer = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Parallax_js_1 = require("./Options/Classes/Parallax.js");
const parallaxMode = "parallax";
class Parallaxer extends plugin_interactivity_1.ExternalInteractorBase {
    maxDistance = 0;
    constructor(container) {
        super(container);
    }
    clear() {
    }
    init() {
    }
    interact(interactivityData) {
        for (const particle of this.container.particles.filter(p => this.isEnabled(interactivityData, p))) {
            this.#parallaxInteract(interactivityData, particle);
        }
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, mouse = interactivityData.mouse, events = (particle?.interactivity ?? container.actualOptions.interactivity)?.events;
        return !!events?.onHover.enable && !!mouse.position && (0, engine_1.isInArray)(parallaxMode, events.onHover.mode);
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "parallax", Parallax_js_1.Parallax, ...sources);
    }
    reset() {
    }
    #parallaxInteract(interactivityData, particle) {
        if (!this.isEnabled(interactivityData, particle)) {
            return;
        }
        const container = this.container, options = container.actualOptions, parallaxOptions = options.interactivity?.modes.parallax;
        if (!parallaxOptions) {
            return;
        }
        const parallaxForce = parallaxOptions.force, mousePos = interactivityData.mouse.position;
        if (!mousePos) {
            return;
        }
        const canvasSize = container.canvas.size, canvasCenter = {
            x: canvasSize.width * engine_1.half,
            y: canvasSize.height * engine_1.half,
        }, parallaxSmooth = parallaxOptions.smooth, factor = particle.getRadius() / parallaxForce, centerDistance = {
            x: (mousePos.x - canvasCenter.x) * factor,
            y: (mousePos.y - canvasCenter.y) * factor,
        }, { offset } = particle;
        offset.x += (centerDistance.x - offset.x) / parallaxSmooth;
        offset.y += (centerDistance.y - offset.y) / parallaxSmooth;
    }
}
exports.Parallaxer = Parallaxer;
