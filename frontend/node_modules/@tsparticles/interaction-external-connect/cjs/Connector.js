"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Connector = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Connect_js_1 = require("./Options/Classes/Connect.js");
const Utils_js_1 = require("./Utils.js");
const connectMode = "connect", minDistance = 0;
class Connector extends plugin_interactivity_1.ExternalInteractorBase {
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
        const container = this.container, connect = container.actualOptions.interactivity?.modes.connect;
        if (!connect) {
            return;
        }
        this.#maxDistance = connect.distance;
        container.retina.connectModeDistance = connect.distance * container.retina.pixelRatio;
        container.retina.connectModeRadius = connect.radius * container.retina.pixelRatio;
    }
    interact(interactivityData) {
        const container = this.container, options = container.actualOptions;
        if (options.interactivity?.events.onHover.enable && interactivityData.status === "pointermove") {
            const mousePos = interactivityData.mouse.position, { connectModeDistance, connectModeRadius } = container.retina;
            if (!connectModeDistance ||
                connectModeDistance < minDistance ||
                !connectModeRadius ||
                connectModeRadius < minDistance ||
                !mousePos) {
                return;
            }
            const distance = Math.abs(connectModeRadius), query = container.particles.grid.queryCircle(mousePos, distance, p => this.isEnabled(interactivityData, p));
            query.forEach((p1, i) => {
                const pos1 = p1.getPosition(), indexOffset = 1;
                for (const p2 of query.slice(i + indexOffset)) {
                    const pos2 = p2.getPosition(), distMax = Math.abs(connectModeDistance), xDiff = Math.abs(pos1.x - pos2.x), yDiff = Math.abs(pos1.y - pos2.y);
                    if (xDiff < distMax && yDiff < distMax) {
                        (0, Utils_js_1.drawConnection)(container, p1, p2);
                    }
                }
            });
        }
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, mouse = interactivityData.mouse, events = (particle?.interactivity ?? container.actualOptions.interactivity)?.events;
        if (!(events?.onHover.enable && mouse.position)) {
            return false;
        }
        return (0, engine_1.isInArray)(connectMode, events.onHover.mode);
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "connect", Connect_js_1.Connect, ...sources);
    }
    reset() {
    }
}
exports.Connector = Connector;
