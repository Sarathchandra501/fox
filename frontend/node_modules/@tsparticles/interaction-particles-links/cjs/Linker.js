"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Linker = void 0;
const engine_1 = require("@tsparticles/engine");
const CircleWarp_js_1 = require("./CircleWarp.js");
const Links_js_1 = require("./Options/Classes/Links.js");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const opacityOffset = 1, minDistance = 0;
function getWarpDistanceSq(dx, dy, canvasSize) {
    const absX = Math.abs(dx), absY = Math.abs(dy), x = Math.min(absX, canvasSize.width - absX), y = Math.min(absY, canvasSize.height - absY);
    return x * x + y * y;
}
class Linker extends plugin_interactivity_1.ParticlesInteractorBase {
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
        this.container.particles.linksColor = undefined;
        this.container.particles.linksColors = new Map();
    }
    interact(p1) {
        if (!p1.options.links) {
            return;
        }
        p1.links = [];
        if (p1.linksDistance && p1.linksDistance > this.#maxDistance) {
            this.#maxDistance = p1.linksDistance;
        }
        const pos1 = p1.getPosition(), container = this.container, canvasSize = container.canvas.size;
        if (pos1.x < engine_1.originPoint.x || pos1.y < engine_1.originPoint.y || pos1.x > canvasSize.width || pos1.y > canvasSize.height) {
            return;
        }
        const linkOpt1 = p1.options.links, optOpacity = linkOpt1.opacity, optDistance = p1.retina.linksDistance ?? minDistance, optDistanceSq = optDistance * Math.abs(optDistance), warp = linkOpt1.warp, query = (warp
            ? new CircleWarp_js_1.CircleWarp(pos1.x, pos1.y, optDistance, canvasSize).query(container.particles.grid)
            : container.particles.grid.queryCircle(pos1, optDistance));
        for (const p2 of query) {
            const linkOpt2 = p2.options.links;
            if (p1 === p2 ||
                !linkOpt2?.enable ||
                linkOpt1.id !== linkOpt2.id ||
                p2.spawning ||
                p2.destroyed ||
                !p2.links ||
                p1.links.some(t => t.destination === p2) ||
                p2.links.some(t => t.destination === p1)) {
                continue;
            }
            const pos2 = p2.getPosition();
            if (pos2.x < engine_1.originPoint.x || pos2.y < engine_1.originPoint.y || pos2.x > canvasSize.width || pos2.y > canvasSize.height) {
                continue;
            }
            const dx = pos1.x - pos2.x, dy = pos1.y - pos2.y, distDirectSq = dx * dx + dy * dy, distWarpSq = warp && linkOpt2.warp ? getWarpDistanceSq(dx, dy, canvasSize) : distDirectSq, distanceSq = Math.min(distDirectSq, distWarpSq);
            if (distanceSq > optDistanceSq) {
                continue;
            }
            const distance = Math.sqrt(distanceSq), opacityLine = (opacityOffset - distance / optDistance) * optOpacity;
            this.#setColor(p1);
            p1.links.push({
                destination: p2,
                opacity: opacityLine,
                color: this.#getLinkColor(p1, p2),
                isWarped: distWarpSq < distDirectSq,
            });
        }
    }
    isEnabled(particle) {
        return !!particle.options.links?.enable;
    }
    loadParticlesOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "links", Links_js_1.Links, ...sources);
    }
    reset() {
    }
    #getLinkColor(p1, p2) {
        const container = this.container, linksOptions = p1.options.links;
        if (!linksOptions) {
            return;
        }
        const linkColor = linksOptions.id !== undefined
            ? container.particles.linksColors.get(linksOptions.id)
            : container.particles.linksColor;
        return (0, engine_1.getLinkColor)(p1, p2, linkColor, container.hdr);
    }
    #setColor(p1) {
        if (!p1.options.links) {
            return;
        }
        const container = this.container, linksOptions = p1.options.links;
        let linkColor = linksOptions.id === undefined
            ? container.particles.linksColor
            : container.particles.linksColors.get(linksOptions.id);
        if (linkColor) {
            return;
        }
        linkColor = (0, engine_1.getLinkRandomColor)(this.#pluginManager, linksOptions.color, linksOptions.blink, linksOptions.consent);
        if (linksOptions.id === undefined) {
            container.particles.linksColor = linkColor;
        }
        else {
            container.particles.linksColors.set(linksOptions.id, linkColor);
        }
    }
}
exports.Linker = Linker;
