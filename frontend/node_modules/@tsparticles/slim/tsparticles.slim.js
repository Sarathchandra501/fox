(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* tsParticles v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.bundles = g.__tsParticlesInternals.bundles || {};
(function (exports, basic, pluginEasingQuad, shapeEmoji, interactionExternalAttract, interactionExternalBounce, interactionExternalBubble, interactionExternalConnect, interactionExternalDestroy, interactionExternalGrab, interactionExternalParallax, interactionExternalPause, interactionExternalPush, interactionExternalRemove, interactionExternalRepulse, interactionExternalSlow, shapeImage, pluginInteractivity, updaterLife, shapeLine, updaterPaint, interactionParticlesAttract, interactionParticlesCollisions, interactionParticlesLinks, shapePolygon, updaterRotate, shapeSquare, shapeStar) {
    'use strict';

    async function loadSlim(engine) {
        engine.checkVersion("4.6.0");
        await engine.pluginManager.register(async (e) => {
            const loadInteractivityForSlim = async (e) => {
                await pluginInteractivity.loadInteractivityPlugin(e);
                await Promise.all([
                    interactionExternalParallax.loadExternalParallaxInteraction(e),
                    interactionExternalAttract.loadExternalAttractInteraction(e),
                    interactionExternalBounce.loadExternalBounceInteraction(e),
                    interactionExternalBubble.loadExternalBubbleInteraction(e),
                    interactionExternalConnect.loadExternalConnectInteraction(e),
                    interactionExternalDestroy.loadExternalDestroyInteraction(e),
                    interactionExternalGrab.loadExternalGrabInteraction(e),
                    interactionExternalPause.loadExternalPauseInteraction(e),
                    interactionExternalPush.loadExternalPushInteraction(e),
                    interactionExternalRemove.loadExternalRemoveInteraction(e),
                    interactionExternalRepulse.loadExternalRepulseInteraction(e),
                    interactionExternalSlow.loadExternalSlowInteraction(e),
                    interactionParticlesAttract.loadParticlesAttractInteraction(e),
                    interactionParticlesCollisions.loadParticlesCollisionsInteraction(e),
                    interactionParticlesLinks.loadParticlesLinksInteraction(e),
                ]);
            };
            await Promise.all([
                basic.loadBasic(e),
                loadInteractivityForSlim(e),
                pluginEasingQuad.loadEasingQuadPlugin(e),
                shapeEmoji.loadEmojiShape(e),
                shapeImage.loadImageShape(e),
                shapeLine.loadLineShape(e),
                shapePolygon.loadPolygonShape(e),
                shapeSquare.loadSquareShape(e),
                shapeStar.loadStarShape(e),
                updaterLife.loadLifeUpdater(e),
                updaterPaint.loadPaintUpdater(e),
                updaterRotate.loadRotateUpdater(e),
            ]);
        });
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadSlim = loadSlim;

    exports.loadSlim = loadSlim;

})(g.__tsParticlesInternals.bundles.slim = g.__tsParticlesInternals.bundles.slim || {}, g.__tsParticlesInternals.bundles.basic, g.__tsParticlesInternals.plugins.easingQuad, g.__tsParticlesInternals.shapes.emoji, g.__tsParticlesInternals.interactions.externalAttract, g.__tsParticlesInternals.interactions.externalBounce, g.__tsParticlesInternals.interactions.externalBubble, g.__tsParticlesInternals.interactions.externalConnect, g.__tsParticlesInternals.interactions.externalDestroy, g.__tsParticlesInternals.interactions.externalGrab, g.__tsParticlesInternals.interactions.externalParallax, g.__tsParticlesInternals.interactions.externalPause, g.__tsParticlesInternals.interactions.externalPush, g.__tsParticlesInternals.interactions.externalRemove, g.__tsParticlesInternals.interactions.externalRepulse, g.__tsParticlesInternals.interactions.externalSlow, g.__tsParticlesInternals.shapes.image, g.__tsParticlesInternals.plugins.interactivity, g.__tsParticlesInternals.updaters.life, g.__tsParticlesInternals.shapes.line, g.__tsParticlesInternals.updaters.paint, g.__tsParticlesInternals.interactions.particlesAttract, g.__tsParticlesInternals.interactions.particlesCollisions, g.__tsParticlesInternals.interactions.particlesLinks, g.__tsParticlesInternals.shapes.polygon, g.__tsParticlesInternals.updaters.rotate, g.__tsParticlesInternals.shapes.square, g.__tsParticlesInternals.shapes.star);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadSlim: (globalThis.__tsParticlesInternals.bundles.slim || {}).loadSlim });
globalThis.__tsParticlesInternals = globalThis.__tsParticlesInternals || {};
if (!globalThis.__tsParticlesInternals.engine || !globalThis.__tsParticlesInternals.engine.tsParticles) {
  globalThis.__tsParticlesInternals.engine = globalThis.__tsParticlesInternals.bundles.slim || {};
}
