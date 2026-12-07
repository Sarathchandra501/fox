"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.divDestroy = divDestroy;
exports.mouseDestroy = mouseDestroy;
const engine_1 = require("@tsparticles/engine");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const toleranceFactor = 10;
function processDestroy(container, area) {
    const query = container.particles.grid.query(area);
    for (const particle of query) {
        particle.destroy();
    }
}
function singleSelectorDestroy(container, selector, div) {
    const query = (0, engine_1.safeDocument)().querySelectorAll(selector);
    if (!query.length) {
        return;
    }
    query.forEach(item => {
        const elem = item, pxRatio = container.retina.pixelRatio, pos = {
            x: (elem.offsetLeft + elem.offsetWidth * engine_1.half) * pxRatio,
            y: (elem.offsetTop + elem.offsetHeight * engine_1.half) * pxRatio,
        }, radius = elem.offsetWidth * engine_1.half * pxRatio, tolerance = toleranceFactor * pxRatio, area = div.type === plugin_interactivity_1.DivType.circle
            ? new engine_1.Circle(pos.x, pos.y, radius + tolerance)
            : new engine_1.Rectangle(elem.offsetLeft * pxRatio - tolerance, elem.offsetTop * pxRatio - tolerance, elem.offsetWidth * pxRatio + tolerance * engine_1.double, elem.offsetHeight * pxRatio + tolerance * engine_1.double);
        processDestroy(container, area);
    });
}
function divDestroy(container, divs, destroyMode) {
    (0, plugin_interactivity_1.divModeExecute)(destroyMode, divs, (selector, div) => {
        singleSelectorDestroy(container, selector, div);
    });
}
function mouseDestroy(container, interactivityData) {
    const pxRatio = container.retina.pixelRatio, tolerance = toleranceFactor * pxRatio, mousePos = interactivityData.mouse.position, radius = container.retina.destroyModeDistance;
    if (!radius || radius < engine_1.minRadius || !mousePos) {
        return;
    }
    processDestroy(container, new engine_1.Circle(mousePos.x, mousePos.y, radius + tolerance));
}
