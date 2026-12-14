import React, { useMemo } from 'react';
import Particles, { ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';

// Stable init callback across the app lifecycle
const initEngine = async (engine) => {
  await loadSlim(engine);
};

const ParticleBackground = ({ className = '' }) => {
  const options = useMemo(() => ({
    fullScreen: { enable: false },
    background: {
      color: {
        value: 'transparent',
      },
    },
    fpsLimit: 60,
    interactivity: {
      detectsOn: 'window',
      events: {
        onHover: {
          enable: true,
          mode: 'grab',
        },
        onClick: {
          enable: true,
          mode: 'push',
        },
      },
      modes: {
        grab: {
          distance: 160,
          links: {
            opacity: 0.55,
            color: '#C68A2B',
          },
        },
        push: {
          quantity: 3,
        },
      },
    },
    particles: {
      color: {
        value: ['#C68A2B', '#e0a648', '#3c6382', '#ffffff'],
      },
      links: {
        color: '#C68A2B',
        distance: 130,
        enable: true,
        opacity: 0.2,
        width: 1,
      },
      move: {
        direction: 'none',
        enable: true,
        outModes: {
          default: 'bounce',
        },
        random: true,
        speed: 0.9,
        straight: false,
      },
      number: {
        density: {
          enable: true,
          width: 900,
          height: 900,
        },
        value: 45,
      },
      opacity: {
        value: { min: 0.2, max: 0.65 },
      },
      shape: {
        type: 'circle',
      },
      size: {
        value: { min: 1, max: 2.8 },
      },
    },
    detectRetina: true,
  }), []);

  return (
    <div className={`absolute inset-0 pointer-events-none z-0 overflow-hidden ${className}`}>
      <ParticlesProvider init={initEngine}>
        <Particles
          id="tsparticles-hero"
          options={options}
          className="w-full h-full"
        />
      </ParticlesProvider>
    </div>
  );
};

export default ParticleBackground;
