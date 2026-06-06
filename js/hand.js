// hand.js - Hand gesture detection using MediaPipe Hands
// Detects finger count gestures for geometry transformations

class HandGestureDetector {
  constructor() {
    this.hands = null;
    this.camera = null;
    this.isRunning = false;
    this.lastGesture = null;
    this.gestureCallbacks = {};
    this.gestureHoldTime = 800; // ms to hold gesture before triggering
    this.gestureTimer = null;
    this.pendingGesture = null;
    this.gestureConfidence = 0;
    this.onGestureUpdate = null; // callback for UI updates
  }

  async init(videoElement) {
    this.videoElement = videoElement;

    // Load MediaPipe Hands
    this.hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5
    });

    this.hands.onResults((results) => this.processResults(results));

    this.camera = new Camera(videoElement, {
      onFrame: async () => {
        if (this.isRunning) {
          await this.hands.send({ image: videoElement });
        }
      },
      width: 640,
      height: 480
    });

    return this;
  }

  start() {
    this.isRunning = true;
    this.camera.start();
  }

  stop() {
    this.isRunning = false;
    if (this.camera) this.camera.stop();
    if (this.gestureTimer) clearTimeout(this.gestureTimer);
  }

  processResults(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      this.pendingGesture = null;
      if (this.onGestureUpdate) this.onGestureUpdate(null, 0);
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const fingerCount = this.countFingers(landmarks);
    const gesture = this.mapFingerCountToGesture(fingerCount);

    if (this.onGestureUpdate) {
      this.onGestureUpdate(gesture, fingerCount);
    }

    if (gesture !== this.pendingGesture) {
      this.pendingGesture = gesture;
      if (this.gestureTimer) clearTimeout(this.gestureTimer);

      if (gesture) {
        this.gestureTimer = setTimeout(() => {
          if (this.pendingGesture === gesture) {
            this.triggerGesture(gesture);
          }
        }, this.gestureHoldTime);
      }
    }
  }

  countFingers(landmarks) {
    // Finger tip and pip joint indices
    const fingerTips = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky
    const fingerPips = [6, 10, 14, 18];
    const thumbTip = 4;
    const thumbIp = 3;
    const thumbMcp = 2;

    let count = 0;

    // Thumb: check if tip is to the side of IP joint
    const thumbExtended = Math.abs(landmarks[thumbTip].x - landmarks[thumbIp].x) > 0.04;
    if (thumbExtended) count++;

    // Other fingers: tip above pip joint (y decreases upward in image space)
    for (let i = 0; i < fingerTips.length; i++) {
      if (landmarks[fingerTips[i]].y < landmarks[fingerPips[i]].y) {
        count++;
      }
    }

    return count;
  }

  mapFingerCountToGesture(count) {
    switch (count) {
      case 1:
      case 2: return 'translasi';
      case 3: return 'rotasi';
      case 5: return 'refleksi';
      default: return null;
    }
  }

  onGesture(gestureName, callback) {
    this.gestureCallbacks[gestureName] = callback;
  }

  triggerGesture(gesture) {
    if (this.lastGesture !== gesture) {
      this.lastGesture = gesture;
      if (this.gestureCallbacks[gesture]) {
        this.gestureCallbacks[gesture]();
      }
      if (this.gestureCallbacks['any']) {
        this.gestureCallbacks['any'](gesture);
      }
      // Reset after 2 seconds so same gesture can retrigger
      setTimeout(() => { this.lastGesture = null; }, 2000);
    }
  }
}

window.HandGestureDetector = HandGestureDetector;