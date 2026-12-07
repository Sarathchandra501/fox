"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.divBounce = divBounce;
exports.mouseBounce = mouseBounce;
exports.rectBounce = rectBounce;
const engine_1 = require("@tsparticles/engine");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const halfPI = Math.PI * engine_1.half, toleranceFactor = 10;
function processBounce(container, position, radius, area, enabledCb) {
    const query = container.particles.grid.query(area, enabledCb);
    for (const particle of query) {
        if (area instanceof engine_1.Circle) {
            (0, engine_1.circleBounce)((0, engine_1.circleBounceDataFromParticle)(particle), {
                position,
                radius,
                mass: radius ** engine_1.squareExp * halfPI,
                velocity: engine_1.Vector.origin,
                factor: engine_1.Vector.origin,
            });
        }
        else if (area instanceof engine_1.Rectangle) {
            rectBounce(particle, (0, engine_1.calculateBounds)(position, radius));
        }
    }
}
function singleSelectorBounce(container, selector, div, bounceCb) {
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
        bounceCb(pos, radius, area);
    });
}
function divBounce(container, divs, bounceMode, enabledCb) {
    (0, plugin_interactivity_1.divModeExecute)(bounceMode, divs, (selector, div) => {
        singleSelectorBounce(container, selector, div, (pos, radius, area) => {
            processBounce(container, pos, radius, area, enabledCb);
        });
    });
}
function mouseBounce(container, interactivityData, enabledCb) {
    const pxRatio = container.retina.pixelRatio, tolerance = toleranceFactor * pxRatio, mousePos = interactivityData.mouse.position, radius = container.retina.bounceModeDistance;
    if (!radius || radius < engine_1.minRadius || !mousePos) {
        return;
    }
    processBounce(container, mousePos, radius, new engine_1.Circle(mousePos.x, mousePos.y, radius + tolerance), enabledCb);
}
function rectSideBounce(data) {
    const res = { bounced: false }, { pSide, pOtherSide, rectSide, rectOtherSide, velocity, factor } = data;
    if (pOtherSide.min < rectOtherSide.min ||
        pOtherSide.min > rectOtherSide.max ||
        pOtherSide.max < rectOtherSide.min ||
        pOtherSide.max > rectOtherSide.max) {
        return res;
    }
    if ((pSide.max >= rectSide.min && pSide.max <= (rectSide.max + rectSide.min) * engine_1.half && velocity > engine_1.minVelocity) ||
        (pSide.min <= rectSide.max && pSide.min > (rectSide.max + rectSide.min) * engine_1.half && velocity < engine_1.minVelocity)) {
        res.velocity = velocity * -factor;
        res.bounced = true;
    }
    return res;
}
function rectBounce(particle, divBounds) {
    const pPos = particle.getPosition(), size = particle.getRadius(), bounds = (0, engine_1.calculateBounds)(pPos, size), bounceOptions = particle.options.bounce, resH = rectSideBounce({
        pSide: {
            min: bounds.left,
            max: bounds.right,
        },
        pOtherSide: {
            min: bounds.top,
            max: bounds.bottom,
        },
        rectSide: {
            min: divBounds.left,
            max: divBounds.right,
        },
        rectOtherSide: {
            min: divBounds.top,
            max: divBounds.bottom,
        },
        velocity: particle.velocity.x,
        factor: (0, engine_1.getRangeValue)(bounceOptions.horizontal.value),
    });
    if (resH.bounced) {
        if (resH.velocity !== undefined) {
            particle.velocity.x = resH.velocity;
        }
        if (resH.position !== undefined) {
            particle.position.x = resH.position;
        }
    }
    const resV = rectSideBounce({
        pSide: {
            min: bounds.top,
            max: bounds.bottom,
        },
        pOtherSide: {
            min: bounds.left,
            max: bounds.right,
        },
        rectSide: {
            min: divBounds.top,
            max: divBounds.bottom,
        },
        rectOtherSide: {
            min: divBounds.left,
            max: divBounds.right,
        },
        velocity: particle.velocity.y,
        factor: (0, engine_1.getRangeValue)(bounceOptions.vertical.value),
    });
    if (resV.bounced) {
        if (resV.velocity !== undefined) {
            particle.velocity.y = resV.velocity;
        }
        if (resV.position !== undefined) {
            particle.position.y = resV.position;
        }
    }
}
