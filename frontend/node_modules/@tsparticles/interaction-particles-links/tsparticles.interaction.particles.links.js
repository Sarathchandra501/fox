(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* Particles Interaction v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.interactions = g.__tsParticlesInternals.interactions || {};
(function (exports, pluginInteractivity, engine) {
    'use strict';

    class CircleWarp extends engine.Circle {
        #canvasSize;
        constructor(x, y, radius, canvasSize) {
            super(x, y, radius);
            this.#canvasSize = canvasSize;
        }
        contains(point) {
            const center = this.position, dx = point.x - center.x, dy = point.y - center.y, dxSq = dx * dx, dySq = dy * dy, radiusSq = this.radius * this.radius;
            if (dxSq + dySq <= radiusSq) {
                return true;
            }
            const { width, height } = this.#canvasSize, left = point.x - width - center.x, right = point.x + width - center.x, top = point.y - height - center.y, bottom = point.y + height - center.y;
            return Math.min(dxSq, left * left, right * right) + Math.min(dySq, top * top, bottom * bottom) <= radiusSq;
        }
        intersects(range) {
            if (super.intersects(range)) {
                return true;
            }
            const { width, height } = this.#canvasSize, pos = range.position, shifts = [
                { x: -width, y: 0 },
                { x: width, y: 0 },
                { x: 0, y: -height },
                { x: 0, y: height },
                { x: -width, y: -height },
                { x: width, y: height },
                { x: -width, y: height },
                { x: width, y: -height },
            ];
            for (const shift of shifts) {
                const shiftedPos = { x: pos.x + shift.x, y: pos.y + shift.y };
                let shiftedRange;
                if (range instanceof engine.Circle) {
                    shiftedRange = new engine.Circle(shiftedPos.x, shiftedPos.y, range.radius);
                }
                else {
                    const rect = range;
                    shiftedRange = new engine.Rectangle(shiftedPos.x, shiftedPos.y, rect.size.width, rect.size.height);
                }
                if (super.intersects(shiftedRange)) {
                    return true;
                }
            }
            return false;
        }
        query(grid) {
            const { x, y } = this.position, { width, height } = this.#canvasSize, radius = this.radius, crossesLeft = x - radius <= engine.originPoint.x, crossesRight = x + radius >= width, crossesTop = y - radius <= engine.originPoint.y, crossesBottom = y + radius >= height;
            if (!crossesLeft && !crossesRight && !crossesTop && !crossesBottom) {
                return grid.query(this);
            }
            const xShifts = [engine.originPoint.x], yShifts = [engine.originPoint.y];
            if (crossesLeft) {
                xShifts.push(width);
            }
            if (crossesRight) {
                xShifts.push(-width);
            }
            if (crossesTop) {
                yShifts.push(height);
            }
            if (crossesBottom) {
                yShifts.push(-height);
            }
            const particles = new Set();
            for (const dx of xShifts) {
                for (const dy of yShifts) {
                    for (const particle of grid.queryCircle({ x: x + dx, y: y + dy }, radius)) {
                        particles.add(particle);
                    }
                }
            }
            return [...particles];
        }
    }

    class LinksShadow {
        blur = 5;
        color = new engine.OptionsColor();
        enable = false;
        constructor() {
            this.color.value = "#000";
        }
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "blur", data.blur);
            this.color = engine.OptionsColor.create(this.color, data.color);
            engine.loadProperty(this, "enable", data.enable);
        }
    }

    class LinksTriangle {
        color;
        enable = false;
        frequency = 1;
        opacity;
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            if (data.color !== undefined) {
                this.color = engine.OptionsColor.create(this.color, data.color);
            }
            engine.loadProperty(this, "enable", data.enable);
            engine.loadProperty(this, "frequency", data.frequency);
            engine.loadProperty(this, "opacity", data.opacity);
        }
    }

    class Links {
        blink = false;
        color = new engine.OptionsColor();
        consent = false;
        distance = 100;
        enable = false;
        frequency = 1;
        id;
        opacity = 1;
        shadow = new LinksShadow();
        triangles = new LinksTriangle();
        warp = false;
        width = 1;
        constructor() {
            this.color.value = "#fff";
        }
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "id", data.id);
            engine.loadProperty(this, "blink", data.blink);
            this.color = engine.OptionsColor.create(this.color, data.color);
            engine.loadProperty(this, "consent", data.consent);
            engine.loadProperty(this, "distance", data.distance);
            engine.loadProperty(this, "enable", data.enable);
            engine.loadProperty(this, "frequency", data.frequency);
            engine.loadProperty(this, "opacity", data.opacity);
            this.shadow.load(data.shadow);
            this.triangles.load(data.triangles);
            engine.loadProperty(this, "width", data.width);
            engine.loadProperty(this, "warp", data.warp);
        }
    }

    const opacityOffset = 1, minDistance$1 = 0;
    function getWarpDistanceSq(dx, dy, canvasSize) {
        const absX = Math.abs(dx), absY = Math.abs(dy), x = Math.min(absX, canvasSize.width - absX), y = Math.min(absY, canvasSize.height - absY);
        return x * x + y * y;
    }
    class Linker extends pluginInteractivity.ParticlesInteractorBase {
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
            if (pos1.x < engine.originPoint.x || pos1.y < engine.originPoint.y || pos1.x > canvasSize.width || pos1.y > canvasSize.height) {
                return;
            }
            const linkOpt1 = p1.options.links, optOpacity = linkOpt1.opacity, optDistance = p1.retina.linksDistance ?? minDistance$1, optDistanceSq = optDistance * Math.abs(optDistance), warp = linkOpt1.warp, query = (warp
                ? new CircleWarp(pos1.x, pos1.y, optDistance, canvasSize).query(container.particles.grid)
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
                if (pos2.x < engine.originPoint.x || pos2.y < engine.originPoint.y || pos2.x > canvasSize.width || pos2.y > canvasSize.height) {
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
            engine.loadOptionProperty(options, "links", Links, ...sources);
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
            return engine.getLinkColor(p1, p2, linkColor, container.hdr);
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
            linkColor = engine.getLinkRandomColor(this.#pluginManager, linksOptions.color, linksOptions.blink, linksOptions.consent);
            if (linksOptions.id === undefined) {
                container.particles.linksColor = linkColor;
            }
            else {
                container.particles.linksColors.set(linksOptions.id, linkColor);
            }
        }
    }

    class LinksPlugin {
        id = "links";
        #pluginManager;
        constructor(pluginManager) {
            this.#pluginManager = pluginManager;
        }
        async getPlugin(container) {
            const { LinkInstance } = await Promise.resolve().then(function () { return LinkInstance$1; });
            return new LinkInstance(this.#pluginManager, container);
        }
        loadOptions() {
        }
        needsPlugin() {
            return true;
        }
    }

    async function loadParticlesLinksInteraction(engine) {
        engine.checkVersion("4.6.0");
        await engine.pluginManager.register((e) => {
            const pluginManager = e.pluginManager;
            pluginInteractivity.ensureInteractivityPluginLoaded(e);
            pluginManager.addPlugin(new LinksPlugin(pluginManager));
            pluginManager.addInteractor?.("particlesLinks", container => {
                return Promise.resolve(new Linker(pluginManager, container));
            });
        });
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadParticlesLinksInteraction = loadParticlesLinksInteraction;

    function getLinkKey(ids) {
        return [...ids].sort((a, b) => a - b).join("_");
    }
    function setLinkFrequency(particles, dictionary) {
        const key = getLinkKey(particles.map(t => t.id));
        let res = dictionary.get(key);
        if (res === undefined) {
            res = engine.getRandom();
            dictionary.set(key, res);
        }
        return res;
    }

    const minOpacity = 0, minWidth = 0, minDistance = 0, maxFrequency = 1, defaultFrequency = 0;
    class LinkInstance {
        #colorCache = new Map();
        #container;
        #freqs;
        #pluginManager;
        constructor(pluginManager, container) {
            this.#pluginManager = pluginManager;
            this.#container = container;
            this.#freqs = { links: new Map(), triangles: new Map() };
        }
        drawParticle(context, particle) {
            const { links, options } = particle;
            if (!links?.length || !options.links) {
                return;
            }
            const linkOpts = options.links, width = particle.retina.linksWidth ?? minWidth, pos1 = particle.getPosition(), twinkle = particle.options["twinkle"]?.links, trianglesEnabled = linkOpts.triangles.enable, p1Destinations = trianglesEnabled ? new Set(links.map(l => l.destination.id)) : null, originalAlpha = context.globalAlpha;
            let currentColorStyle = "", currentWidth = -1, currentAlpha = -1, pathOpen = false;
            const flushLines = () => {
                if (pathOpen) {
                    context.stroke();
                    pathOpen = false;
                }
            };
            for (const link of links) {
                if (linkOpts.frequency < maxFrequency &&
                    this.#getLinkFrequency(particle, link.destination) > linkOpts.frequency) {
                    continue;
                }
                const pos2 = link.destination.getPosition();
                if (trianglesEnabled && !link.isWarped && p1Destinations) {
                    flushLines();
                    this.#drawTriangles(options, particle, link, p1Destinations, pos1, pos2, context);
                }
                if (link.opacity <= minOpacity || width <= minWidth) {
                    continue;
                }
                if (!linkOpts.enable) {
                    continue;
                }
                let opacity = link.opacity, colorLine = link.color;
                const twinkleRgb = twinkle?.enable && engine.getRandom() < twinkle.frequency
                    ? engine.rangeColorToRgb(this.#pluginManager, twinkle.color)
                    : undefined;
                if (twinkle && twinkleRgb) {
                    colorLine = twinkleRgb;
                    opacity = engine.getRangeValue(twinkle.opacity);
                }
                if (!colorLine) {
                    const linkColor = linkOpts.id !== undefined
                        ? this.#container.particles.linksColors.get(linkOpts.id)
                        : this.#container.particles.linksColor;
                    colorLine = engine.getLinkColor(particle, link.destination, linkColor);
                }
                if (!colorLine) {
                    continue;
                }
                const colorStyle = this.#getCachedStyle(colorLine);
                if (colorStyle !== currentColorStyle || width !== currentWidth || opacity !== currentAlpha) {
                    flushLines();
                    context.strokeStyle = colorStyle;
                    context.lineWidth = width;
                    context.globalAlpha = opacity;
                    currentColorStyle = colorStyle;
                    currentWidth = width;
                    currentAlpha = opacity;
                    context.beginPath();
                    pathOpen = true;
                }
                if (link.isWarped) {
                    const canvasSize = this.#container.canvas.size, dx = pos2.x - pos1.x, dy = pos2.y - pos1.y;
                    let sx = engine.originPoint.x, sy = engine.originPoint.y;
                    if (Math.abs(dx) > canvasSize.width * engine.half) {
                        sx = dx > minDistance ? -canvasSize.width : canvasSize.width;
                    }
                    if (Math.abs(dy) > canvasSize.height * engine.half) {
                        sy = dy > minDistance ? -canvasSize.height : canvasSize.height;
                    }
                    context.moveTo(pos1.x, pos1.y);
                    context.lineTo(pos2.x + sx, pos2.y + sy);
                    context.moveTo(pos1.x - sx, pos1.y - sy);
                    context.lineTo(pos2.x, pos2.y);
                }
                else {
                    context.moveTo(pos1.x, pos1.y);
                    context.lineTo(pos2.x, pos2.y);
                }
            }
            flushLines();
            context.globalAlpha = originalAlpha;
        }
        init() {
            this.#freqs.links.clear();
            this.#freqs.triangles.clear();
            this.#colorCache.clear();
            return Promise.resolve();
        }
        particleCreated(particle) {
            particle.links = [];
            if (!particle.options.links) {
                return;
            }
            particle.linksDistance = particle.options.links.distance;
            particle.linksWidth = particle.options.links.width;
            const ratio = this.#container.retina.pixelRatio;
            particle.retina.linksDistance = particle.linksDistance * ratio;
            particle.retina.linksWidth = particle.linksWidth * ratio;
        }
        particleDestroyed(particle) {
            particle.links = [];
        }
        #drawTriangles(options, p1, link, p1Destinations, pos1, pos2, context) {
            const p2 = link.destination, triangleOptions = options.links?.triangles;
            if (!triangleOptions?.enable || !p2.options.links?.triangles.enable) {
                return;
            }
            const p2Links = p2.links;
            if (!p2Links?.length) {
                return;
            }
            for (const vertex of p2Links) {
                if (vertex.isWarped ||
                    this.#getLinkFrequency(p2, vertex.destination) > p2.options.links.frequency ||
                    !p1Destinations.has(vertex.destination.id)) {
                    continue;
                }
                const p3 = vertex.destination;
                if (this.#getTriangleFrequency(p1, p2, p3) > (options.links?.triangles.frequency ?? defaultFrequency)) {
                    continue;
                }
                const opacityTriangle = triangleOptions.opacity ?? (link.opacity + vertex.opacity) * engine.half, colorTriangle = engine.rangeColorToRgb(this.#pluginManager, triangleOptions.color) ?? link.color;
                if (!colorTriangle || opacityTriangle <= minOpacity) {
                    continue;
                }
                const pos3 = p3.getPosition();
                context.save();
                context.fillStyle = this.#getCachedStyle(colorTriangle);
                context.globalAlpha = opacityTriangle;
                context.beginPath();
                context.moveTo(pos1.x, pos1.y);
                context.lineTo(pos2.x, pos2.y);
                context.lineTo(pos3.x, pos3.y);
                context.closePath();
                context.fill();
                context.restore();
            }
        }
        #getCachedStyle(rgb) {
            const key = `${rgb.r},${rgb.g},${rgb.b}-${this.#container.hdr}-${this.#container.peakNits}-${this.#container.hdrMode}`;
            let style = this.#colorCache.get(key);
            if (!style) {
                style = engine.getStyleFromRgb(rgb, this.#container.hdr, undefined, this.#container.peakNits, this.#container.hdrMode);
                this.#colorCache.set(key, style);
            }
            return style;
        }
        #getLinkFrequency(p1, p2) {
            return setLinkFrequency([p1, p2], this.#freqs.links);
        }
        #getTriangleFrequency(p1, p2, p3) {
            return setLinkFrequency([p1, p2, p3], this.#freqs.triangles);
        }
    }

    var LinkInstance$1 = /*#__PURE__*/Object.freeze({
        __proto__: null,
        LinkInstance: LinkInstance
    });

    exports.Links = Links;
    exports.LinksShadow = LinksShadow;
    exports.LinksTriangle = LinksTriangle;
    exports.loadParticlesLinksInteraction = loadParticlesLinksInteraction;

})(g.__tsParticlesInternals.interactions.particlesLinks = g.__tsParticlesInternals.interactions.particlesLinks || {}, g.__tsParticlesInternals.plugins.interactivity, g.__tsParticlesInternals.engine);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadParticlesLinksInteraction: (globalThis.__tsParticlesInternals.interactions.particlesLinks || {}).loadParticlesLinksInteraction });
