// camera_utils.js - Camera and canvas utilities for AR Geometry App

class CameraUtils {
  constructor() {
    this.stream = null;
    this.videoElement = null;
    this.isActive = false;
  }

  async startCamera(videoElement, facingMode = 'user') {
    this.videoElement = videoElement;
    try {
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoElement.srcObject = this.stream;
      videoElement.play();
      this.isActive = true;
      return true;
    } catch (err) {
      console.error('Camera error:', err);
      return false;
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
    this.isActive = false;
  }

  // Capture screenshot of a DOM element
  async captureElement(element) {
    if (typeof html2canvas === 'undefined') {
      console.error('html2canvas not loaded');
      return null;
    }
    const canvas = await html2canvas(element, {
      useCORS: true,
      allowTaint: true,
      scale: 2
    });
    return canvas;
  }

  // Save canvas as image
  saveCanvasAsImage(canvas, filename = 'transformasi-geometri.png') {
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  // Apply translation transform to canvas
  applyTranslation(ctx, tx, ty) {
    ctx.translate(tx, ty);
  }

  // Apply rotation transform to canvas
  applyRotation(ctx, angle, cx, cy) {
    ctx.translate(cx, cy);
    ctx.rotate(angle * Math.PI / 180);
    ctx.translate(-cx, -cy);
  }

  // Apply reflection transform to canvas
  applyReflection(ctx, axis, canvasWidth, canvasHeight) {
    if (axis === 'horizontal') {
      ctx.translate(0, canvasHeight);
      ctx.scale(1, -1);
    } else if (axis === 'vertical') {
      ctx.translate(canvasWidth, 0);
      ctx.scale(-1, 1);
    }
  }

  // Draw image on canvas with transform
  drawImageOnCanvas(canvas, img, transform = {}) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();

    const { type, tx, ty, angle, reflectAxis } = transform;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    if (type === 'translasi') {
      this.applyTranslation(ctx, tx || 0, ty || 0);
    } else if (type === 'rotasi') {
      this.applyRotation(ctx, angle || 0, cx, cy);
    } else if (type === 'refleksi') {
      this.applyReflection(ctx, reflectAxis || 'horizontal', canvas.width, canvas.height);
    }

    // Draw image centered
    const scale = Math.min(canvas.width / img.width, canvas.height / img.height) * 0.8;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const drawX = (canvas.width - drawW) / 2;
    const drawY = (canvas.height - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // Check if device is mobile
  static isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      || window.innerWidth < 768;
  }
}

window.CameraUtils = CameraUtils;