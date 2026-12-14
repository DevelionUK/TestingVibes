import Phaser from "phaser";

const PALETTE = {
  acid: 0xc9f36a,
  cream: "#e7ebdf",
  muted: "#9da69b",
  line: 0xb9c4a8,
};

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenu");
  }

  create() {
    this.atlas = this.add.image(0, 0, "field-atlas").setOrigin(0.5);
    this.shade = this.add.rectangle(0, 0, 1, 1, 0x030607, 0.35).setOrigin(0);
    this.artwork = this.add.graphics();
    this.brandMark = this.add.graphics();
    this.textElements = this.createTextElements();
    this.menuButtons = [
      this.createMenuButton("PLAY TERMS OF AGREEMENT", "TermsOfAgreement"),
      this.createMenuButton("PLAY BUG HUNTER", "BugHunter"),
      this.createMenuButton("PLAY THE MANY TYPES OF TESTING", "ManyTypesOfTesting"),
    ];

    this.scale.on("resize", this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", this.layout, this);
    });
    this.layout();

    const screenReaderStatus = document.querySelector("#screen-reader-status");
    if (screenReaderStatus) {
      screenReaderStatus.textContent = "Testing Vibes main menu. A field guide to software testing.";
    }

  }

  createMenuButton(label, sceneKey) {
    const graphics = this.add.graphics();
    const zone = this.add.zone(0, 0, 1, 1).setInteractive({ useHandCursor: true });
    const text = this.add.text(0, 0, label, {
      fontFamily: "Courier New, monospace",
      fontSize: "12px",
      fontStyle: "bold",
      color: PALETTE.cream,
      letterSpacing: 1.5,
    }).setOrigin(0.5);
    const arrow = this.add.text(0, 0, "↗", {
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      color: "#c9f36a",
    }).setOrigin(0.5);
    const button = { graphics, zone, text, arrow, hovered: false };

    zone.on("pointerover", () => {
      button.hovered = true;
      this.drawMenuButton(button);
    });
    zone.on("pointerout", () => {
      button.hovered = false;
      this.drawMenuButton(button);
    });
    zone.on("pointerup", () => this.scene.start(sceneKey));
    return button;
  }

  createTextElements() {
    const add = (text, style) => this.add.text(0, 0, text, style);
    return {
      wordmark: add("TESTING VIBES", {
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: PALETTE.cream,
        letterSpacing: 3,
      }),
      issue: add("RICHARD ADAMS", {
        fontFamily: "Courier New, monospace",
        fontSize: "10px",
        color: PALETTE.muted,
        letterSpacing: 2,
      }).setOrigin(1, 0),
      coordinates: add("51°30'26.4\"N    00°07'39.0\"W", {
        fontFamily: "Courier New, monospace",
        fontSize: "9px",
        color: PALETTE.muted,
        letterSpacing: 1,
      }).setOrigin(0.5),
      eyebrow: add("A FIELD GUIDE TO SOFTWARE TESTING", {
        fontFamily: "Courier New, monospace",
        fontSize: "11px",
        color: "#c9f36a",
        letterSpacing: 3,
      }).setOrigin(0.5),
      titleTop: add("Testing", {
        fontFamily: "Arial, sans-serif",
        fontSize: "88px",
        fontStyle: "bold",
        color: PALETTE.cream,
      }).setOrigin(0.5),
      titleBottom: add("Vibes", {
        fontFamily: "Arial, sans-serif",
        fontSize: "88px",
        fontStyle: "bold",
        color: "#c9f36a",
      }).setOrigin(0.5),
      subline: add("BUGS, LAUGHS & BOLD CURIOSITY", {
        fontFamily: "Courier New, monospace",
        fontSize: "10px",
        color: PALETTE.cream,
        letterSpacing: 1.7,
      }).setOrigin(0.5),
      footerLeft: add("OBSERVE  ·  EXPLORE  ·  DISCOVER", {
        fontFamily: "Courier New, monospace",
        fontSize: "9px",
        color: PALETTE.muted,
        letterSpacing: 1.4,
      }),
      footerRight: add("AN ARCADE FOR CURIOUS MINDS", {
        fontFamily: "Courier New, monospace",
        fontSize: "9px",
        color: PALETTE.muted,
        letterSpacing: 1.4,
      }).setOrigin(1, 0),
    };
  }

  layout() {
    const { width, height } = this.scale;
    const shortSide = Math.min(width, height);
    const margin = Math.max(28, Math.min(70, width * 0.055));
    const centerX = width / 2;
    const centerY = height * 0.5;
    this.textElements.issue.setVisible(width >= 500);
    this.textElements.footerRight.setVisible(width >= 500);
    this.textElements.eyebrow.setFontSize(width < 430 ? 9 : 11);
    this.textElements.subline.setFontSize(width < 430 ? 9 : 10);
    this.textElements.footerLeft.setFontSize(width < 430 ? 8 : 9);

    const source = this.textures.get("field-atlas").getSourceImage();
    const coverScale = Math.max(width / source.width, height / source.height);
    this.atlas.setPosition(centerX, height / 2).setScale(coverScale);
    this.shade.setSize(width, height);

    this.layoutBrand(margin, width, height);
    this.textElements.coordinates.setPosition(centerX, Math.max(76, centerY - shortSide * 0.3));
    this.textElements.eyebrow.setPosition(centerX, centerY - shortSide * 0.19);

    const titleSize = Math.round(Math.min(104, Math.max(48, shortSide * 0.135), width * 0.17));
    this.textElements.titleTop.setFontSize(titleSize);
    this.textElements.titleBottom.setFontSize(titleSize);
    this.textElements.titleTop.setPosition(centerX, centerY - titleSize * 0.37);
    this.textElements.titleBottom.setPosition(centerX, centerY + titleSize * 0.47);
    this.textElements.subline.setPosition(centerX, centerY + titleSize * 1.25);
    this.textElements.footerLeft.setPosition(margin, height - margin + 6);
    this.textElements.footerRight.setPosition(width - margin, height - margin + 6);
    this.drawFrame(margin, width, height);
    this.drawBrandMark(margin + 1, 42);
    const buttonWidth = Math.min(352, width - margin * 2);
    const buttonStep = 48;
    const firstButtonY = Math.min(
      centerY + shortSide * 0.25,
      height - margin - 42 - buttonStep * (this.menuButtons.length - 1),
    );
    this.menuButtons.forEach((button, index) => {
      button.x = centerX;
      button.y = firstButtonY + index * buttonStep;
      button.width = buttonWidth;
      this.drawMenuButton(button);
    });
  }

  drawMenuButton(button) {
    if (!button.width) return;
    const height = 44;
    const x = button.x - button.width / 2;
    const y = button.y - height / 2;
    const stroke = button.hovered ? PALETTE.acid : PALETTE.line;
    button.graphics.clear();
    button.graphics.fillStyle(button.hovered ? 0xc9f36a : 0x0b1210, 0.92);
    button.graphics.fillRoundedRect(x, y, button.width, height, 8);
    button.graphics.lineStyle(1, stroke, 0.9);
    button.graphics.strokeRoundedRect(x, y, button.width, height, 8);
    button.zone.disableInteractive();
    button.zone.setPosition(button.x, button.y);
    button.zone.setSize(button.width, height);
    button.zone.setInteractive({ useHandCursor: true });
    button.text
      .setPosition(button.x - 7, button.y)
      .setColor(button.hovered ? "#10170c" : PALETTE.cream)
      .setFontSize(button.width < 300 ? 10 : 12);
    button.arrow
      .setPosition(button.x + button.width / 2 - 22, button.y)
      .setColor(button.hovered ? "#10170c" : "#c9f36a");
  }

  layoutBrand(margin, width, height) {
    const y = Math.max(35, Math.min(54, height * 0.065));
    this.textElements.wordmark.setPosition(margin + 35, y - 9);
    this.textElements.issue.setPosition(width - margin, y - 7);
  }

  drawFrame(margin, width, height) {
    this.artwork.clear();
    this.artwork.lineStyle(1, PALETTE.line, 0.26);
    this.artwork.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

    const tick = 9;
    this.artwork.lineStyle(1, PALETTE.acid, 0.7);
    [
      [margin, margin, 1, 1],
      [width - margin, margin, -1, 1],
      [margin, height - margin, 1, -1],
      [width - margin, height - margin, -1, -1],
    ].forEach(([x, y, dx, dy]) => {
      this.artwork.beginPath();
      this.artwork.moveTo(x, y + dy * tick);
      this.artwork.lineTo(x, y);
      this.artwork.lineTo(x + dx * tick, y);
      this.artwork.strokePath();
    });

    this.artwork.lineStyle(1, PALETTE.line, 0.24);
    this.artwork.beginPath();
    this.artwork.moveTo(margin + 2, height * 0.18);
    this.artwork.lineTo(width - margin - 2, height * 0.18);
    this.artwork.moveTo(margin + 2, height - margin - 31);
    this.artwork.lineTo(width - margin - 2, height - margin - 31);
    this.artwork.strokePath();

    const cx = width / 2;
    const dividerY = height * 0.5 + Math.min(width, height) * 0.245;
    this.artwork.fillStyle(PALETTE.acid, 0.92);
    this.artwork.fillCircle(cx, dividerY, 2);
    this.artwork.lineStyle(1, PALETTE.line, 0.35);
    this.artwork.beginPath();
    this.artwork.moveTo(cx - 78, dividerY);
    this.artwork.lineTo(cx - 14, dividerY);
    this.artwork.moveTo(cx + 14, dividerY);
    this.artwork.lineTo(cx + 78, dividerY);
    this.artwork.strokePath();
  }

  drawBrandMark(x, y) {
    this.brandMark.clear();
    this.brandMark.lineStyle(1.3, PALETTE.acid, 0.9);
    this.brandMark.strokeCircle(x + 10, y, 10);
    this.brandMark.lineStyle(1.2, PALETTE.cream, 0.85);
    this.brandMark.beginPath();
    this.brandMark.moveTo(x + 10, y - 5);
    this.brandMark.lineTo(x + 10, y + 5);
    this.brandMark.moveTo(x + 5, y);
    this.brandMark.lineTo(x + 15, y);
    this.brandMark.moveTo(x + 6, y - 6);
    this.brandMark.lineTo(x + 2, y - 11);
    this.brandMark.moveTo(x + 14, y - 6);
    this.brandMark.lineTo(x + 18, y - 11);
    this.brandMark.strokePath();
    this.brandMark.fillStyle(PALETTE.acid, 1);
    this.brandMark.fillCircle(x + 2, y - 11, 1.4);
    this.brandMark.fillCircle(x + 18, y - 11, 1.4);
  }
}
