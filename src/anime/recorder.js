// Records the middle 9:16 slice of the screen as a 1080x1920 video.

// The 9:16 area of a width x height screen
export function reelFrame(width, height) {
  const w = Math.min(width, (height * 9) / 16);
  const h = (w * 16) / 9;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

export function createRecorder(stage) {
  const out = document.createElement("canvas");
  out.width = 1080;
  out.height = 1920;
  const g = out.getContext("2d");
  let media = null;

  const copy = () => {
    const f = reelFrame(stage.width, stage.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(stage, f.x, f.y, f.w, f.h, 0, 0, out.width, out.height);
  };

  return {
    get active() {
      return media !== null;
    },
    // Call after every drawn frame
    update() {
      if (media) copy();
    },
    start() {
      const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
      const chunks = [];
      copy();
      media = new MediaRecorder(out.captureStream(30), { mimeType: type, videoBitsPerSecond: 12_000_000 });
      media.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      media.onstop = () => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob(chunks, { type }));
        link.download = `summon-${Date.now()}.${type.startsWith("video/mp4") ? "mp4" : "webm"}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      };
      media.start();
    },
    stop() {
      media?.stop();
      media = null;
    },
  };
}
