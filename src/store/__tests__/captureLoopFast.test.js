import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserGlobals, freshPinia } from '../../test-helpers/browserEnv.js';

installBrowserGlobals();

const { apiStore } = await import('@/store/store');
const { useCameraStore } = await import('@/store/cameraStore');
const { useImagetStore } = await import('@/store/imageStore');

// Runs one capture and returns the skipAnalysis argument of startCapture().
async function skipAnalysisFor(t, { looping, save }) {
  freshPinia();
  apiStore().profileInfo = { SnapShotControlSettings: { Save: save } };
  const cameraStore = useCameraStore();
  const imageStore = useImagetStore();
  imageStore.imageData = 'blob:old';
  t.mock.method(imageStore, 'getImage', async () => {
    imageStore.imageData = 'blob:new';
  });
  let args;
  cameraStore.isLooping = looping;
  await cameraStore.capturePhoto(
    {
      startCapture: async (...a) => {
        args = a;
        cameraStore.isLooping = false; // only one round
      },
      getImageData: async () => ({ Success: true, Response: {} }),
    },
    0.01,
    100
  );
  assert.equal(args[4], save);
  return args[6];
}

test('a loop asks for pictures without analysis', async (t) => {
  assert.equal(await skipAnalysisFor(t, { looping: true, save: false }), true);
});

test('a loop that saves its images keeps the analysis', async (t) => {
  assert.equal(await skipAnalysisFor(t, { looping: true, save: true }), false);
});

test('a single picture keeps the analysis', async (t) => {
  assert.equal(await skipAnalysisFor(t, { looping: false, save: false }), false);
  assert.equal(await skipAnalysisFor(t, { looping: false, save: true }), false);
});
