"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyDistance = applyDistance;
exports.move = move;
exports.spin = spin;
exports.applyPath = applyPath;
exports.getProximitySpeedFactor = getProximitySpeedFactor;
exports.initSpin = initSpin;
const engine_1 = require("@tsparticles/engine");
const moveSpeedFactor = 60, minSpinRadius = 0, spinFactor = 0.01, defaultPathDelay = 0, noDecay = 1;
function applyDistance(particle) {
    const initialPosition = particle.initialPosition, dx = initialPosition.x - particle.position.x, dy = initialPosition.y - particle.position.y, dxFixed = Math.abs(dx), dyFixed = Math.abs(dy), { maxDistance } = particle.retina, hDistance = maxDistance.horizontal, vDistance = maxDistance.vertical;
    if (!hDistance && !vDistance) {
        return;
    }
    const hasHDistance = (hDistance && dxFixed >= hDistance) ?? false, hasVDistance = (vDistance && dyFixed >= vDistance) ?? false;
    if ((hasHDistance || hasVDistance) && !particle.misplaced) {
        particle.misplaced = (!!hDistance && dxFixed > hDistance) || (!!vDistance && dyFixed > vDistance);
        if (hDistance) {
            particle.velocity.x = particle.velocity.y * engine_1.half - particle.velocity.x;
        }
        if (vDistance) {
            particle.velocity.y = particle.velocity.x * engine_1.half - particle.velocity.y;
        }
    }
    else if ((!hDistance || dxFixed < hDistance) && (!vDistance || dyFixed < vDistance) && particle.misplaced) {
        particle.misplaced = false;
    }
    else if (particle.misplaced) {
        const pos = particle.position, vel = particle.velocity;
        if (hDistance &&
            ((pos.x < initialPosition.x && vel.x < engine_1.minVelocity) || (pos.x > initialPosition.x && vel.x > engine_1.minVelocity))) {
            vel.x *= -(0, engine_1.getRandom)();
        }
        if (vDistance &&
            ((pos.y < initialPosition.y && vel.y < engine_1.minVelocity) || (pos.y > initialPosition.y && vel.y > engine_1.minVelocity))) {
            vel.y *= -(0, engine_1.getRandom)();
        }
    }
}
function move(particle, moveOptions, moveSpeed, maxSpeed, moveDrift, reduceFactor, delta) {
    applyPath(particle, delta);
    const gravityOptions = particle.gravity, gravityFactor = gravityOptions?.enable && gravityOptions.inverse ? -engine_1.identity : engine_1.identity, initialVelocityX = particle.velocity.x, initialVelocityY = particle.velocity.y, deltaFactor = delta.factor || engine_1.identity, decay = particle.moveDecay ?? noDecay, decayFactor = decay < 0 ? decay : decay ** deltaFactor, accelerationX = moveDrift && moveSpeed ? moveDrift / (moveSpeedFactor * moveSpeed) : 0, accelerationY = gravityOptions?.enable && moveSpeed
        ? (gravityFactor * gravityOptions.acceleration) / (moveSpeedFactor * moveSpeed)
        : 0, integrateAcceleration = (acceleration) => {
        if (decay <= 0 || decay === noDecay) {
            return acceleration * deltaFactor;
        }
        return (acceleration * (engine_1.identity - decayFactor)) / -Math.log(decay);
    };
    if (decay > 0) {
        particle.velocity.multTo(decayFactor);
    }
    particle.velocity.x += integrateAcceleration(accelerationX);
    particle.velocity.y += integrateAcceleration(accelerationY);
    if (decay <= 0) {
        particle.velocity.multTo(decayFactor);
    }
    const velocity = particle.velocity.mult(moveSpeed);
    let speedClamped = false;
    if (gravityOptions?.enable &&
        maxSpeed > engine_1.minVelocity &&
        ((!gravityOptions.inverse && velocity.y >= engine_1.minVelocity && velocity.y >= maxSpeed) ||
            (gravityOptions.inverse && velocity.y <= engine_1.minVelocity && velocity.y <= -maxSpeed))) {
        velocity.y = gravityFactor * maxSpeed;
        speedClamped = true;
        if (moveSpeed) {
            particle.velocity.y = velocity.y / moveSpeed;
        }
    }
    const integrateDecayDisplacement = decay > 0 && decay < noDecay;
    if (integrateDecayDisplacement) {
        const decayRate = -Math.log(decay), decayIntegral = (engine_1.identity - decayFactor) / decayRate, accelerationIntegral = (deltaFactor - decayIntegral) / decayRate;
        velocity.x = (initialVelocityX * decayIntegral + accelerationX * accelerationIntegral) * moveSpeed;
        velocity.y = speedClamped
            ? particle.velocity.y * moveSpeed * deltaFactor
            : (initialVelocityY * decayIntegral + accelerationY * accelerationIntegral) * moveSpeed;
    }
    const zIndexOptions = particle.options.zIndex, zVelocityFactor = (engine_1.identity - particle.zIndexFactor) ** zIndexOptions.velocityRate;
    velocity.multTo(zVelocityFactor);
    velocity.multTo(reduceFactor);
    if (!integrateDecayDisplacement) {
        velocity.multTo(deltaFactor);
    }
    const { position } = particle;
    position.addTo(velocity);
    if (moveOptions.vibrate) {
        position.x += Math.sin(position.x * Math.cos(position.y)) * reduceFactor;
        position.y += Math.cos(position.y * Math.sin(position.x)) * reduceFactor;
    }
}
function spin(container, particle, moveSpeed, reduceFactor) {
    if (!particle.spin) {
        return;
    }
    const spinClockwise = particle.spin.direction === engine_1.RotateDirection.clockwise, updateFunc = {
        x: spinClockwise ? Math.cos : Math.sin,
        y: spinClockwise ? Math.sin : Math.cos,
    };
    particle.position.x =
        particle.spin.center.x + particle.spin.radius * updateFunc.x(particle.spin.angle) * reduceFactor;
    particle.position.y =
        particle.spin.center.y + particle.spin.radius * updateFunc.y(particle.spin.angle) * reduceFactor;
    particle.spin.radius += particle.spin.acceleration * reduceFactor;
    const maxCanvasSize = Math.max(container.canvas.size.width, container.canvas.size.height), halfMaxSize = maxCanvasSize * engine_1.half;
    if (particle.spin.radius > halfMaxSize) {
        particle.spin.radius = halfMaxSize;
        particle.spin.acceleration *= -engine_1.identity;
    }
    else if (particle.spin.radius < minSpinRadius) {
        particle.spin.radius = minSpinRadius;
        particle.spin.acceleration *= -engine_1.identity;
    }
    particle.spin.angle += moveSpeed * spinFactor * (engine_1.identity - particle.spin.radius / maxCanvasSize);
}
function applyPath(particle, delta) {
    const particlesOptions = particle.options, pathOptions = particlesOptions.move.path, pathEnabled = pathOptions.enable;
    if (!pathEnabled) {
        return;
    }
    const pathDelay = particle.pathDelay ?? defaultPathDelay;
    if (particle.lastPathTime <= pathDelay) {
        particle.lastPathTime += delta.value;
        return;
    }
    const path = particle.pathGenerator?.generate(particle, delta);
    if (path) {
        particle.velocity.addTo(path);
    }
    if (pathOptions.clamp) {
        particle.velocity.x = (0, engine_1.clamp)(particle.velocity.x, -engine_1.identity, engine_1.identity);
        particle.velocity.y = (0, engine_1.clamp)(particle.velocity.y, -engine_1.identity, engine_1.identity);
    }
    particle.lastPathTime -= pathDelay;
}
function getProximitySpeedFactor(particle) {
    const mod = particle.getModifier("slow");
    return mod?.enabled ? (mod.speedFactor ?? engine_1.identity) : engine_1.identity;
}
function initSpin(container, particle) {
    const options = particle.options, spinOptions = options.move.spin;
    if (!spinOptions.enable) {
        return;
    }
    const spinPos = spinOptions.position ?? { x: 50, y: 50 }, spinFactor = 0.01, spinCenter = {
        x: spinPos.x * spinFactor * container.canvas.size.width,
        y: spinPos.y * spinFactor * container.canvas.size.height,
    }, pos = particle.getPosition(), distance = (0, engine_1.getDistance)(pos, spinCenter), spinAcceleration = (0, engine_1.getRangeValue)(spinOptions.acceleration);
    particle.retina.spinAcceleration = spinAcceleration * container.retina.pixelRatio;
    particle.spin = {
        center: spinCenter,
        direction: particle.velocity.x >= engine_1.minVelocity ? engine_1.RotateDirection.clockwise : engine_1.RotateDirection.counterClockwise,
        angle: (0, engine_1.getRandom)() * engine_1.doublePI,
        radius: distance,
        acceleration: particle.retina.spinAcceleration,
    };
}
