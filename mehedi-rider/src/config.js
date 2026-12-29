/**
 * Central configuration for MEHEDI RIDER Phase 1.
 * All tuning values live here so future spec alignment is a single-file edit.
 */
export const CONFIG = {
  world: {
    roadWidth: 20,           // Total drivable asphalt width (meters)
    shoulderWidth: 3.2,      // Extra kerb/shoulder margin each side
    guardrailOffset: 12.6,   // Hard barrier distance from road centerline
    trackLengthSamples: 420, // Smooth closed-loop spline samples
    groundSize: 1600,
    fogNear: 120,
    fogFar: 620
  },

  vehicle: {
    maxSpeed: 68,            // m/s (~245 km/h)
    maxReverseSpeed: 18,     // m/s (~65 km/h)
    boostMaxSpeed: 88,       // m/s (~317 km/h)
    accelRate: 28,           // m/s^2 base acceleration
    boostAccel: 42,          // m/s^2 when nitro active
    brakeDecel: 48,          // m/s^2 service brake
    handbrakeDecel: 26,      // m/s^2 drift brake
    coastDrag: 7.2,          // m/s^2 rolling + aero baseline
    aeroDrag: 0.0028,        // quadratic air resistance factor
    offroadDrag: 14,         // extra drag on grass/shoulder
    maxSteerAngle: 0.56,     // radians (~32 deg at low speed)
    steerSpeed: 4.8,         // rad/s turn-in rate
    steerReturnSpeed: 6.4,   // rad/s self-centering rate
    wheelBase: 2.82,         // meters
    turnRateBase: 2.35,      // base yaw responsiveness
    gripNormal: 9.2,         // lateral grip on asphalt
    gripDrift: 2.6,          // lateral grip during handbrake drift
    gripOffroad: 4.8,        // lateral grip off asphalt
    nitroMax: 100,
    nitroDrain: 28,          // per second
    nitroRegen: 9,           // per second while not boosting
    collisionRadius: 2.25,
    startOffset: 0.0,        // distance along spline
    startLane: 2.5           // right lane start offset
  },

  camera: {
    defaultMode: 'chase',
    modes: ['chase', 'close', 'hood', 'orbit'],
    fovBase: 60,
    fovMaxBoost: 16,
    chase: {
      distance: 8.6,
      height: 3.35,
      lookAhead: 6.5,
      lookHeight: 1.25,
      posLerp: 7.5,
      lookLerp: 10.5
    },
    close: {
      distance: 5.8,
      height: 2.25,
      lookAhead: 5.5,
      lookHeight: 1.15,
      posLerp: 10.5,
      lookLerp: 13.0
    },
    hood: {
      forward: 0.95,
      height: 1.32,
      lookAhead: 24,
      lookHeight: 1.15
    },
    orbit: {
      distance: 9.5,
      height: 3.6,
      sensitivity: 0.006
    }
  },

  lightingPresets: {
    day: {
      label: 'Day',
      skyTop: '#1f6fd1',
      skyHorizon: '#9fd0f5',
      sunColor: '#fff5e0',
      sunIntensity: 2.4,
      sunPos: [160, 185, 95],
      hemiSky: '#b7ddff',
      hemiGround: '#546148',
      hemiIntensity: 1.05,
      fogColor: '#b7daf2',
      exposure: 1.05,
      nightFactor: 0.0
    },
    sunset: {
      label: 'Sunset',
      skyTop: '#1e2c5c',
      skyHorizon: '#f28c5a',
      sunColor: '#ffaa6b',
      sunIntensity: 2.15,
      sunPos: [-220, 58, -140],
      hemiSky: '#ff9b6e',
      hemiGround: '#322b3a',
      hemiIntensity: 0.85,
      fogColor: '#de906a',
      exposure: 1.08,
      nightFactor: 0.45
    },
    night: {
      label: 'Night',
      skyTop: '#060a18',
      skyHorizon: '#182442',
      sunColor: '#7ea4e8',
      sunIntensity: 0.65,
      sunPos: [90, 140, -110],
      hemiSky: '#3b4e7a',
      hemiGround: '#111520',
      hemiIntensity: 0.45,
      fogColor: '#121b33',
      exposure: 1.12,
      nightFactor: 1.0
    }
  },

  gearRatios: [
    { gear: '1', maxSpeed: 13 },
    { gear: '2', maxSpeed: 24 },
    { gear: '3', maxSpeed: 36 },
    { gear: '4', maxSpeed: 49 },
    { gear: '5', maxSpeed: 62 },
    { gear: '6', maxSpeed: 95 }
  ]
};
