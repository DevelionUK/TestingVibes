import Phaser from "phaser";

const INK = 0x05080a;
const ACID = 0xc9f36a;
const PAPER = "#e7ebdf";
const MUTED = "#778179";

export default class LoadingScene extends Phaser.Scene {
  constructor() {
    super("Loading");
    this.startedAt = 0;
  }

  init() {
    this.startedAt = Date.now();
    this.cameras.main.setBackgroundColor(INK);
    this.createFrame();
    this.createCopy();
    this.createProgress();
    this.scale.on("resize", this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", this.layout, this);
    });
    this.layout();
  }

  preload() {
    this.load.svg("field-atlas", `${import.meta.env.BASE_URL}assets/field-atlas.svg`);
    this.load.on("progress", (value) => this.updateProgress(value));
  }

  create() {
    this.atlas = this.add.image(0, 0, "field-atlas").setDepth(-2);
    this.shade = this.add.rectangle(0, 0, 1, 1, 0x030607, 0.55).setOrigin(0).setDepth(-1);
    this.layout();
    this.updateProgress(1);
    const remaining = Math.max(0, 680 - (Date.now() - this.startedAt));
    this.time.delayedCall(remaining, () => this.scene.start("MainMenu"));
  }

  createFrame() {
    this.frame = this.add.graphics();
    this.frame.lineStyle(1, 0x394239, 0.72);
    this.frame.strokeRect(26, 26, 200, 36);
    this.frame.lineStyle(1, 0x394239, 0.42);
    this.frame.strokeRect(38, 38, 176, 12);
  }

  createCopy() {
    this.brand = this.add.text(0, 0, "TESTING VIBES", {
      fontFamily: "Arial, sans-serif",
      fontSize: "13px",
      fontStyle: "bold",
      color: PAPER,
      letterSpacing: 3,
    }).setOrigin(0.5);

    this.label = this.add.text(0, 0, "FIELD NOTES  /  001", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: "#c9f36a",
      letterSpacing: 2,
    }).setOrigin(0.5);

    this.title = this.add.text(0, 0, "Charting the\nunknown.", {
      fontFamily: "Arial, sans-serif",
      fontSize: "42px",
      fontStyle: "bold",
      color: PAPER,
      align: "center",
      lineSpacing: -8,
    }).setOrigin(0.5);

    this.status = this.add.text(0, 0, "PREPARING YOUR FIELD GUIDE", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: MUTED,
      letterSpacing: 2,
    }).setOrigin(0.5);
  }

  createProgress() {
    this.progressTrack = this.add.graphics();
    this.progressFill = this.add.graphics();
    this.progressText = this.add.text(0, 0, "00%", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: "#c9f36a",
    }).setOrigin(1, 0.5);
  }

  updateProgress(value) {
    if (!this.progressFill || !this.progressTrack) return;
    const width = Math.min(280, this.scale.width * 0.68);
    const x = (this.scale.width - width) / 2;
    const y = this.scale.height / 2 + 92;

    this.progressTrack.clear();
    this.progressTrack.fillStyle(0x28312b, 1);
    this.progressTrack.fillRoundedRect(x, y, width, 3, 2);

    this.progressFill.clear();
    this.progressFill.fillStyle(ACID, 1);
    this.progressFill.fillRoundedRect(x, y, width * value, 3, 2);
    this.progressText.setText(`${Math.round(value * 100).toString().padStart(2, "0")}%`);
    this.progressText.setPosition(x + width, y + 18);

    const screenReaderStatus = document.querySelector("#screen-reader-status");
    if (screenReaderStatus) {
      screenReaderStatus.textContent = `Loading Testing Vibes: ${Math.round(value * 100)} percent.`;
    }
  }

  layout() {
    const { width, height } = this.scale;
    const centerX = width / 2;
    const centerY = height / 2;
    if (this.atlas) {
      const source = this.textures.get("field-atlas").getSourceImage();
      this.atlas.setPosition(centerX, centerY).setScale(
        Math.max(width / source.width, height / source.height),
      );
      this.shade.setSize(width, height);
    }
    this.brand.setPosition(centerX, centerY - 144);
    this.label.setPosition(centerX, centerY - 103);
    this.title.setPosition(centerX, centerY - 13);
    this.status.setPosition(centerX, centerY + 126);
    this.updateProgress(this.load.progress || 0);

    this.frame.clear();
    const margin = Math.min(34, width * 0.08);
    this.frame.lineStyle(1, 0x394239, 0.45);
    this.frame.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    this.drawCorners(margin, width, height);
  }

  drawCorners(margin, width, height) {
    const marks = this.add.graphics();
    marks.lineStyle(1, ACID, 0.65);
    const size = 12;
    [
      [margin, margin, 1, 1],
      [width - margin, margin, -1, 1],
      [margin, height - margin, 1, -1],
      [width - margin, height - margin, -1, -1],
    ].forEach(([x, y, dx, dy]) => {
      marks.beginPath();
      marks.moveTo(x, y + dy * size);
      marks.lineTo(x, y);
      marks.lineTo(x + dx * size, y);
      marks.strokePath();
    });
    if (this.cornerMarks) this.cornerMarks.destroy();
    this.cornerMarks = marks;
  }
}
