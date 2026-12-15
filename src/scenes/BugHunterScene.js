import Phaser from "phaser";
import {
  BUG_HUNTER_CONFIG,
  formatBugHunterMessage,
  getDefectPoints,
  getDefectRevealCount,
  getDueDefectRevealCount,
  rollBadToolEffect,
  rollRegression,
  rollToolReveal,
  rollToolOutcome,
  shouldStartFinalFrenzy,
  takeNextSpecialObject,
} from "../games/bugHunterConfig.js";

const COLORS = {
  acid: 0xc9f36a,
  acidText: "#c9f36a",
  cream: "#e7ebdf",
  muted: "#9da69b",
  red: 0xf17863,
  amber: 0xf1bd67,
};

export default class BugHunterScene extends Phaser.Scene {
  constructor() {
    super("BugHunter");
  }

  create() {
    this.elapsed = 0;
    this.timeLeft = BUG_HUNTER_CONFIG.durationSeconds;
    this.frenzyStarted = false;
    this.score = 0;
    this.defectsCollected = 0;
    this.totalDefects = BUG_HUNTER_CONFIG.counts.defects;
    this.hiddenDefectsRemaining = Math.max(
      0,
      this.totalDefects - BUG_HUNTER_CONFIG.initialVisibleDefects,
    );
    this.nextDefectRevealAt = BUG_HUNTER_CONFIG.defectRevealIntervalSeconds * 1000;
    this.freezeRemaining = 0;
    this.gameOver = false;
    this.moveTarget = null;
    this.nextSpecialSpawnAt = BUG_HUNTER_CONFIG.specialObjectIntervalSeconds * 1000;
    this.spawnedSpecialCounts = {};
    this.entities = [];
    this.defects = [];
    this.insights = [];
    this.hazards = [];
    this.tools = [];
    this.people = [];

    this.atlas = this.add.image(0, 0, "field-atlas").setOrigin(0.5).setDepth(-10);
    this.shade = this.add.rectangle(0, 0, 1, 1, 0x030607, 0.53).setOrigin(0).setDepth(-9);
    this.roomGraphics = this.add.graphics().setDepth(-2);
    this.room = this.getRoomBounds();
    this.createPlayer();
    this.drawRoom();
    this.spawnInitialObjects();
    this.createHud();
    this.layout();
    this.createControls();

    this.scale.on("resize", this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", this.layout, this);
    });

    const status = document.querySelector("#screen-reader-status");
    if (status) {
      status.textContent = "Bug Hunter. Collect all defects before the 60 second timer runs out.";
    }
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.input.on("pointerdown", (pointer) => {
      if (this.gameOver || !this.roomContains(pointer.x, pointer.y)) return;
      this.moveTarget = { x: pointer.x, y: pointer.y };
    });
  }

  createPlayer() {
    const centerX = this.room.x + this.room.width / 2;
    const centerY = this.room.y + this.room.height / 2;
    const glow = this.add.circle(0, 0, 22, COLORS.acid, 0.12);
    const body = this.add.circle(0, 0, BUG_HUNTER_CONFIG.player.radius, COLORS.acid, 1)
      .setStrokeStyle(2, 0x182018);
    const visor = this.add.ellipse(-2, -2, 10, 6, 0x263320, 1);
    const pointer = this.add.triangle(8, 0, 0, -5, 10, 0, 0, 5, 0x172017, 1);
    this.player = this.add.container(centerX, centerY, [glow, body, visor, pointer]).setDepth(5);
    this.playerRadius = BUG_HUNTER_CONFIG.player.radius;
  }

  createButton(label, onClick, variant) {
    const graphics = this.add.graphics().setDepth(24);
    const zone = this.add.zone(0, 0, 1, 1).setDepth(25);
    const text = this.add.text(0, 0, label, {
      fontFamily: "Courier New, monospace",
      fontSize: "9px",
      fontStyle: "bold",
      color: variant === "primary" ? "#10170c" : COLORS.cream,
      letterSpacing: 0.6,
    }).setOrigin(0.5).setDepth(26);
    const button = { graphics, zone, text, label, onClick, variant, hovered: false };
    zone.on("pointerover", () => {
      button.hovered = true;
      this.drawButton(button);
    });
    zone.on("pointerout", () => {
      button.hovered = false;
      this.drawButton(button);
    });
    zone.on("pointerdown", onClick);
    this.drawButton(button);
    return button;
  }

  drawButton(button) {
    if (!button.width || !button.visible) return;
    const x = button.x - button.width / 2;
    const y = button.y - button.height / 2;
    const primary = button.variant === "primary";
    const fill = primary
      ? (button.hovered ? 0xd9ff8a : COLORS.acid)
      : (button.hovered ? 0x24301f : 0x0b100d);
    button.graphics.clear();
    button.graphics.fillStyle(fill, 0.98);
    button.graphics.fillRoundedRect(x, y, button.width, button.height, 7);
    button.graphics.lineStyle(1, primary ? COLORS.acid : 0x58664f, 0.9);
    button.graphics.strokeRoundedRect(x, y, button.width, button.height, 7);
    button.zone.disableInteractive();
    button.zone.setPosition(button.x, button.y);
    button.zone.setSize(button.width, button.height);
    button.zone.setInteractive({ useHandCursor: true });
    button.text
      .setPosition(button.x, button.y)
      .setColor(primary ? "#10170c" : COLORS.cream);
  }

  createHud() {
    this.header = this.add.text(0, 0, "BUG HUNTER", {
      fontFamily: "Arial, sans-serif",
      fontSize: "22px",
      fontStyle: "bold",
      color: COLORS.cream,
      letterSpacing: 1.5,
    }).setOrigin(0.5).setDepth(10);

    this.defectHud = this.add.text(0, 0, "", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: COLORS.acidText,
      letterSpacing: 0.8,
    }).setDepth(10);
    this.scoreHud = this.add.text(0, 0, "", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: COLORS.cream,
      letterSpacing: 0.8,
    }).setOrigin(0.5, 0).setDepth(10);
    this.timerHud = this.add.text(0, 0, "", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: COLORS.cream,
      letterSpacing: 0.8,
    }).setOrigin(1, 0).setDepth(10);
    this.controlsHud = this.add.text(0, 0, "", {
      fontFamily: "Courier New, monospace",
      fontSize: "8px",
      color: COLORS.muted,
      letterSpacing: 0.5,
    }).setOrigin(0.5, 0.5).setDepth(10);

    this.popupPanel = this.add.graphics().setDepth(11).setVisible(false);
    this.popupText = this.add.text(0, 0, "", {
      fontFamily: "Courier New, monospace",
      fontSize: "11px",
      fontStyle: "bold",
      color: COLORS.cream,
      align: "center",
      wordWrap: { width: Math.max(220, this.scale.width - 64) },
      stroke: "#05080a",
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(12).setVisible(false);

    this.freezeOverlay = this.add.rectangle(0, 0, 1, 1, 0x8bc5c8, 0.15)
      .setOrigin(0).setDepth(8).setVisible(false);
    this.freezeText = this.add.text(0, 0, "FROZEN", {
      fontFamily: "Arial, sans-serif",
      fontSize: "24px",
      fontStyle: "bold",
      color: "#e4ffff",
      letterSpacing: 3,
      stroke: "#081012",
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(9).setVisible(false);

    this.controlsHud.setText("MOVE: WASD / ARROWS OR TAP     COLLECT DEFECTS     AVOID INCIDENTS");
    this.menuButton = this.createButton("← MENU", () => this.scene.start("MainMenu"), "quiet");
    this.playAgainButton = this.createButton("PLAY AGAIN", () => this.scene.restart(), "primary");
    this.resultMenuButton = this.createButton("MAIN MENU", () => this.scene.start("MainMenu"), "quiet");

    this.endShade = this.add.rectangle(0, 0, 1, 1, 0x030607, 0.78)
      .setOrigin(0).setDepth(20).setVisible(false);
    this.endPanel = this.add.graphics().setDepth(21).setVisible(false);
    this.endTitle = this.add.text(0, 0, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "30px",
      fontStyle: "bold",
      color: COLORS.cream,
      align: "center",
    }).setOrigin(0.5).setDepth(22).setVisible(false);
    this.endSummary = this.add.text(0, 0, "", {
      fontFamily: "Courier New, monospace",
      fontSize: "11px",
      color: COLORS.acidText,
      align: "center",
      letterSpacing: 1,
      wordWrap: { width: Math.max(220, this.scale.width - 80) },
    }).setOrigin(0.5).setDepth(22).setVisible(false);
  }

  layout() {
    if (!this.player) return;
    const { width, height } = this.scale;
    const previousRoom = this.room;
    const nextRoom = this.getRoomBounds();
    if (previousRoom) this.repositionWorld(previousRoom, nextRoom);
    this.room = nextRoom;

    const source = this.textures.get("field-atlas").getSourceImage();
    this.atlas.setPosition(width / 2, height / 2).setScale(
      Math.max(width / source.width, height / source.height),
    );
    this.shade.setSize(width, height);
    this.drawRoom();

    const margin = Math.max(18, Math.min(42, width * 0.045));
    this.header.setPosition(width / 2, 23).setFontSize(width < 430 ? 18 : 22);
    this.defectHud.setPosition(margin, 52).setFontSize(width < 430 ? 8 : 10);
    this.scoreHud.setPosition(width / 2, 52).setFontSize(width < 430 ? 8 : 10);
    this.timerHud.setPosition(width - margin, 52).setFontSize(width < 430 ? 8 : 10);
    this.controlsHud
      .setPosition(width / 2, height - 15)
      .setFontSize(width < 430 ? 6 : 8)
      .setText(width < 430
        ? "MOVE: WASD / ARROWS OR TAP     AVOID INCIDENTS"
        : "MOVE: WASD / ARROWS OR TAP     COLLECT DEFECTS     AVOID INCIDENTS");
    this.positionButton(this.menuButton, margin + 38, 23, 76, 28);
    this.positionButton(this.playAgainButton, width / 2 - Math.min(68, width * 0.19), height / 2 + 72, 126, 38);
    this.positionButton(this.resultMenuButton, width / 2 + Math.min(68, width * 0.19), height / 2 + 72, 126, 38);

    this.freezeOverlay.setPosition(this.room.x, this.room.y).setSize(this.room.width, this.room.height);
    this.freezeText.setPosition(width / 2, this.room.y + this.room.height / 2);
    this.endShade.setSize(width, height);
    this.drawEndPanel(width, height);
    this.endTitle.setPosition(width / 2, height / 2 - 56).setFontSize(width < 430 ? 24 : 30);
    this.endSummary.setPosition(width / 2, height / 2 + 4)
      .setWordWrapWidth(Math.max(220, width - 100));
    if (this.gameOver) this.updateEndButtons();
    this.updateHud();
  }

  positionButton(button, x, y, width, height) {
    button.x = x;
    button.y = y;
    button.width = width;
    button.height = height;
    button.visible = button === this.menuButton || this.gameOver;
    button.graphics.setVisible(button.visible);
    button.zone.setVisible(button.visible);
    button.text.setVisible(button.visible);
    if (button.visible) this.drawButton(button);
    else button.zone.disableInteractive();
  }

  getRoomBounds() {
    const width = this.scale.width;
    const height = this.scale.height;
    const x = width < 430 ? 14 : 24;
    const y = 94;
    return {
      x,
      y,
      width: Math.max(180, width - x * 2),
      height: Math.max(180, height - y - 34),
    };
  }

  repositionWorld(previous, next) {
    const move = (item) => {
      item.x = next.x + ((item.x - previous.x) / previous.width) * next.width;
      item.y = next.y + ((item.y - previous.y) / previous.height) * next.height;
      item.view.setPosition(item.x, item.y);
    };
    if (this.player) {
      this.player.x = next.x + ((this.player.x - previous.x) / previous.width) * next.width;
      this.player.y = next.y + ((this.player.y - previous.y) / previous.height) * next.height;
    }
    this.entities?.forEach(move);
  }

  drawRoom() {
    const { x, y, width, height } = this.room;
    const graphics = this.roomGraphics;
    graphics.clear();
    graphics.fillStyle(0x0b120e, 0.92);
    graphics.fillRoundedRect(x, y, width, height, 12);
    graphics.lineStyle(1, 0x93a681, 0.7);
    graphics.strokeRoundedRect(x, y, width, height, 12);
    graphics.lineStyle(1, 0x93a681, 0.08);
    for (let gridX = x + 24; gridX < x + width; gridX += 48) {
      graphics.beginPath();
      graphics.moveTo(gridX, y + 1);
      graphics.lineTo(gridX, y + height - 1);
      graphics.strokePath();
    }
    for (let gridY = y + 24; gridY < y + height; gridY += 48) {
      graphics.beginPath();
      graphics.moveTo(x + 1, gridY);
      graphics.lineTo(x + width - 1, gridY);
      graphics.strokePath();
    }

    this.furniture = [
      { x: x + width * 0.06, y: y + height * 0.07, width: width * 0.2, height: height * 0.11 },
      { x: x + width * 0.74, y: y + height * 0.07, width: width * 0.2, height: height * 0.11 },
      { x: x + width * 0.08, y: y + height * 0.79, width: width * 0.19, height: height * 0.11 },
      { x: x + width * 0.73, y: y + height * 0.79, width: width * 0.2, height: height * 0.11 },
    ];
    this.furniture.forEach((item, index) => {
      graphics.fillStyle(index % 2 ? 0x18231a : 0x202c20, 0.96);
      graphics.fillRoundedRect(item.x, item.y, item.width, item.height, 7);
      graphics.lineStyle(1, 0x718264, 0.6);
      graphics.strokeRoundedRect(item.x, item.y, item.width, item.height, 7);
      graphics.fillStyle(0x080d0a, 0.9);
      graphics.fillRoundedRect(item.x + 8, item.y + 7, item.width - 16, item.height * 0.48, 4);
      graphics.lineStyle(1, 0xc9f36a, 0.28);
      graphics.beginPath();
      graphics.moveTo(item.x + 14, item.y + item.height * 0.68);
      graphics.lineTo(item.x + item.width - 14, item.y + item.height * 0.68);
      graphics.strokePath();
    });
  }

  spawnInitialObjects() {
    const visibleAtStart = Math.min(
      this.totalDefects,
      BUG_HUNTER_CONFIG.initialVisibleDefects,
    );
    for (let index = 0; index < visibleAtStart; index += 1) this.spawnDefect();
    for (let index = 0; index < BUG_HUNTER_CONFIG.initialSpecialObjects; index += 1) {
      if (!this.spawnNextSpecialObject()) break;
    }
  }

  revealHiddenDefects(count) {
    const revealed = getDefectRevealCount(this.hiddenDefectsRemaining, count);
    for (let index = 0; index < revealed; index += 1) this.spawnDefect();
    this.hiddenDefectsRemaining -= revealed;
    return revealed;
  }

  spawnScheduledDefects() {
    const intervalMilliseconds = BUG_HUNTER_CONFIG.defectRevealIntervalSeconds * 1000;
    const dueCount = getDueDefectRevealCount(
      this.elapsed,
      this.nextDefectRevealAt,
      this.hiddenDefectsRemaining,
    );
    if (dueCount > 0) {
      this.revealHiddenDefects(dueCount);
      this.nextDefectRevealAt += dueCount * intervalMilliseconds;
    }
    if (this.hiddenDefectsRemaining === 0) this.nextDefectRevealAt = Number.POSITIVE_INFINITY;
  }

  spawnNextSpecialObject() {
    const specialObject = takeNextSpecialObject(this.spawnedSpecialCounts);
    if (!specialObject) return false;

    switch (specialObject.type) {
      case "insight":
        this.spawnInsight();
        break;
      case "tool":
        this.spawnTool();
        break;
      case "person":
        this.spawnPerson();
        break;
      case "hazard":
        this.spawnHazard(specialObject.hazard);
        break;
      default:
        throw new Error(`Unknown Bug Hunter object type: ${specialObject.type}`);
    }
    return true;
  }

  randomPosition(radius = 18) {
    const { x, y, width, height } = this.room;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const position = {
        x: Phaser.Math.Between(x + radius + 12, x + width - radius - 12),
        y: Phaser.Math.Between(y + radius + 12, y + height - radius - 12),
      };
      const farFromPlayer = !this.player
        || Phaser.Math.Distance.Between(position.x, position.y, this.player.x, this.player.y) > 76;
      const clearFurniture = !this.isBlocked(position.x, position.y, radius);
      const clearItems = this.entities.every((item) =>
        Phaser.Math.Distance.Between(position.x, position.y, item.x, item.y) > radius + item.radius + 22);
      if (farFromPlayer && clearFurniture && clearItems) return position;
    }
    return {
      x: Phaser.Math.Between(x + radius + 4, x + width - radius - 4),
      y: Phaser.Math.Between(y + radius + 4, y + height - radius - 4),
    };
  }

  addEntity(type, view, radius, collection) {
    const position = this.randomPosition(radius);
    const item = { type, view, radius, x: position.x, y: position.y, phase: Math.random() * Math.PI * 2 };
    view.setPosition(item.x, item.y).setDepth(4);
    this.entities.push(item);
    collection.push(item);
    return item;
  }

  spawnDefect() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0xe86f5b, 1);
    graphics.fillEllipse(0, 0, 18, 24);
    graphics.lineStyle(2, 0x331a17, 1);
    graphics.beginPath();
    graphics.moveTo(0, -9);
    graphics.lineTo(0, 9);
    graphics.moveTo(-7, -4);
    graphics.lineTo(7, 4);
    graphics.moveTo(7, -4);
    graphics.lineTo(-7, 4);
    graphics.moveTo(-3, -11);
    graphics.lineTo(-8, -16);
    graphics.moveTo(3, -11);
    graphics.lineTo(8, -16);
    graphics.strokePath();
    graphics.fillStyle(0xf6e9cf, 1);
    graphics.fillCircle(-3, -3, 1.5);
    graphics.fillCircle(3, -3, 1.5);
    this.addEntity("defect", this.add.container(0, 0, [graphics]), 14, this.defects);
  }

  spawnInsight() {
    const graphics = this.add.graphics();
    graphics.lineStyle(3, COLORS.acid, 1);
    graphics.strokeCircle(-4, -4, 9);
    graphics.beginPath();
    graphics.moveTo(2, 2);
    graphics.lineTo(11, 11);
    graphics.strokePath();
    graphics.fillStyle(0xe8f5c2, 0.7);
    graphics.fillCircle(-6, -6, 2);
    const label = this.add.text(0, 19, "INSIGHT", {
      fontFamily: "Courier New, monospace",
      fontSize: "7px",
      fontStyle: "bold",
      color: "#c9f36a",
      letterSpacing: 0.5,
    }).setOrigin(0.5);
    const view = this.add.container(0, 0, [graphics, label]);
    this.addEntity("insight", view, 18, this.insights);
  }

  spawnHazard(hazard) {
    const graphics = this.add.graphics();
    const accent = hazard.id === "serverError" ? COLORS.red : COLORS.amber;
    graphics.fillStyle(0x1d1513, 0.98);
    graphics.fillRoundedRect(-42, -19, 84, 38, 6);
    graphics.lineStyle(1.5, accent, 0.95);
    graphics.strokeRoundedRect(-42, -19, 84, 38, 6);
    const tag = this.add.text(0, -5, hazard.tag, {
      fontFamily: "Arial, sans-serif",
      fontSize: "13px",
      fontStyle: "bold",
      color: hazard.id === "serverError" ? "#ff9c84" : "#ffd78f",
    }).setOrigin(0.5);
    const label = this.add.text(0, 9, hazard.label, {
      fontFamily: "Courier New, monospace",
      fontSize: "5px",
      fontStyle: "bold",
      color: COLORS.cream,
      letterSpacing: 0.1,
    }).setOrigin(0.5);
    const view = this.add.container(0, 0, [graphics, tag, label]);
    const item = this.addEntity("hazard", view, 28, this.hazards);
    item.hazard = hazard;
  }

  spawnTool() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x18241b, 0.98);
    graphics.fillCircle(0, 0, 21);
    graphics.lineStyle(1, 0x9db58b, 0.9);
    graphics.strokeCircle(0, 0, 21);
    const icon = this.add.text(0, -1, "🔧", {
      fontFamily: "Segoe UI Emoji, sans-serif",
      fontSize: "22px",
    }).setOrigin(0.5);
    const label = this.add.text(0, 24, "TOOL", {
      fontFamily: "Courier New, monospace",
      fontSize: "7px",
      color: COLORS.cream,
      letterSpacing: 0.5,
    }).setOrigin(0.5);
    const view = this.add.container(0, 0, [graphics, icon, label]);
    this.addEntity("tool", view, 24, this.tools);
  }

  spawnPerson() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0xf0c6a1, 1);
    graphics.fillCircle(0, -7, 6);
    graphics.fillStyle(0x6da987, 1);
    graphics.fillRoundedRect(-7, 0, 14, 14, 4);
    graphics.lineStyle(2, 0xd7e2c6, 0.9);
    graphics.beginPath();
    graphics.moveTo(-4, 13);
    graphics.lineTo(-7, 20);
    graphics.moveTo(4, 13);
    graphics.lineTo(7, 20);
    graphics.strokePath();
    const view = this.add.container(0, 0, [graphics]);
    const item = this.addEntity("person", view, 13, this.people);
    const angle = Math.random() * Math.PI * 2;
    item.vx = Math.cos(angle) * 46;
    item.vy = Math.sin(angle) * 46;
  }

  update(_time, delta) {
    if (this.gameOver) return;
    const seconds = delta / 1000;
    this.elapsed += delta;
    this.timeLeft = Math.max(0, this.timeLeft - seconds);
    if (shouldStartFinalFrenzy(this.timeLeft, this.frenzyStarted)) this.startFinalFrenzy();
    if (this.timeLeft <= 0) {
      this.finishGame(false);
      return;
    }
    this.spawnScheduledSpecialObjects();
    this.spawnScheduledDefects();

    this.freezeRemaining = Math.max(0, this.freezeRemaining - seconds);
    this.player.setAlpha(this.freezeRemaining > 0 ? 0.5 : 1);
    this.freezeOverlay.setVisible(this.freezeRemaining > 0);
    this.freezeText.setVisible(this.freezeRemaining > 0);
    this.updatePeople(delta);
    if (this.freezeRemaining <= 0) this.movePlayer(delta);
    this.animateEntities();
    if (this.freezeRemaining <= 0) this.checkCollisions();
    this.updateHud();
  }

  spawnScheduledSpecialObjects() {
    const intervalMilliseconds = BUG_HUNTER_CONFIG.specialObjectIntervalSeconds * 1000;
    while (this.elapsed >= this.nextSpecialSpawnAt) {
      if (!this.spawnNextSpecialObject()) {
        this.nextSpecialSpawnAt = Number.POSITIVE_INFINITY;
        return;
      }
      this.nextSpecialSpawnAt += intervalMilliseconds;
    }
  }

  startFinalFrenzy() {
    this.frenzyStarted = true;
    const { addedDefects, scoreMultiplier } = BUG_HUNTER_CONFIG.finalFrenzy;
    this.totalDefects += addedDefects;
    for (let index = 0; index < addedDefects; index += 1) this.spawnDefect();
    this.showPopup(formatBugHunterMessage("finalFrenzy", {
      count: addedDefects,
      multiplier: scoreMultiplier,
    }), "good");

    const status = document.querySelector("#screen-reader-status");
    if (status) {
      status.textContent = `Final frenzy! ${addedDefects} new bugs appeared. Bug points are now multiplied by ${scoreMultiplier}.`;
    }
    this.updateHud();
  }

  updatePeople(delta) {
    const step = delta / 1000;
    this.people.forEach((person) => {
      const nextX = person.x + person.vx * step;
      const nextY = person.y + person.vy * step;
      if (!this.roomContains(nextX, nextY) || this.isBlocked(nextX, nextY, person.radius)) {
        person.vx *= -1;
        person.vy *= -1;
      } else {
        person.x = nextX;
        person.y = nextY;
        person.view.setPosition(person.x, person.y);
      }
    });
  }

  movePlayer(delta) {
    let dx = Number(this.cursors.right.isDown || this.keys.right.isDown)
      - Number(this.cursors.left.isDown || this.keys.left.isDown);
    let dy = Number(this.cursors.down.isDown || this.keys.down.isDown)
      - Number(this.cursors.up.isDown || this.keys.up.isDown);

    if (dx || dy) {
      this.moveTarget = null;
    } else if (this.moveTarget) {
      dx = this.moveTarget.x - this.player.x;
      dy = this.moveTarget.y - this.player.y;
      if (Math.hypot(dx, dy) < 6) {
        this.moveTarget = null;
        return;
      }
    }

    const length = Math.hypot(dx, dy);
    if (!length) return;
    dx /= length;
    dy /= length;
    const distance = BUG_HUNTER_CONFIG.player.speed * (delta / 1000);
    const nextX = Phaser.Math.Clamp(this.player.x + dx * distance,
      this.room.x + this.playerRadius, this.room.x + this.room.width - this.playerRadius);
    const nextY = Phaser.Math.Clamp(this.player.y + dy * distance,
      this.room.y + this.playerRadius, this.room.y + this.room.height - this.playerRadius);
    if (!this.isBlocked(nextX, this.player.y, this.playerRadius)) this.player.x = nextX;
    if (!this.isBlocked(this.player.x, nextY, this.playerRadius)) this.player.y = nextY;
  }

  animateEntities() {
    this.entities.forEach((item) => {
      const bob = Math.sin(this.elapsed * 0.004 + item.phase) * 3;
      item.view.setPosition(item.x, item.y + bob);
      if (item.type === "defect" || item.type === "insight" || item.type === "tool") {
        item.view.rotation = Math.sin(this.elapsed * 0.0015 + item.phase) * 0.08;
      }
    });
  }

  checkCollisions() {
    const collectRadius = BUG_HUNTER_CONFIG.player.catchRadius;
    for (const defect of [...this.defects]) {
      if (this.touches(defect, collectRadius)) this.collectDefect(defect);
      if (this.gameOver) return;
    }
    for (const insight of [...this.insights]) {
      if (this.touches(insight, collectRadius)) this.collectInsight(insight);
    }
    for (const hazard of [...this.hazards]) {
      if (this.touches(hazard, collectRadius)) this.hitHazard(hazard);
    }
    for (const tool of [...this.tools]) {
      if (this.touches(tool, collectRadius)) this.hitTool(tool);
    }
    for (const person of [...this.people]) {
      if (this.touches(person, collectRadius)) this.bumpPerson(person);
    }
  }

  touches(item, catchRadius) {
    return Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y)
      <= this.playerRadius + item.radius + catchRadius;
  }

  collectDefect(defect) {
    this.removeEntity(defect, this.defects);
    this.defectsCollected += 1;
    const points = getDefectPoints(BUG_HUNTER_CONFIG.points.defect, this.frenzyStarted);
    this.score += points;
    if (rollRegression()) {
      const added = BUG_HUNTER_CONFIG.effects.regressionAddedDefects;
      this.totalDefects += added;
      for (let index = 0; index < added; index += 1) this.spawnDefect();
      this.showPopup(formatBugHunterMessage("defectRegression", {
        points,
        count: added,
      }), "bad");
    } else {
      this.showPopup(formatBugHunterMessage("defect", { points }), "good");
    }
    if (this.defectsCollected >= this.totalDefects) this.finishGame(true);
  }

  collectInsight(insight) {
    this.removeEntity(insight, this.insights);
    this.score += BUG_HUNTER_CONFIG.points.insight;
    this.showPopup(formatBugHunterMessage("insight", { points: BUG_HUNTER_CONFIG.points.insight }), "good");
  }

  hitHazard(hazard) {
    this.removeEntity(hazard, this.hazards);
    this.freezeRemaining = BUG_HUNTER_CONFIG.effects.freezeSeconds;
    this.showPopup(formatBugHunterMessage("hazard", {
      label: hazard.hazard.label,
      seconds: BUG_HUNTER_CONFIG.effects.freezeSeconds,
    }), "bad");
  }

  hitTool(tool) {
    this.removeEntity(tool, this.tools);
    if (this.hiddenDefectsRemaining > 0 && rollToolReveal()) {
      this.revealHiddenDefects(1);
      this.showPopup(formatBugHunterMessage("toolReveal"), "good");
      return;
    }

    if (rollToolOutcome() === "good") {
      const caught = [...this.defects]
        .sort((first, second) =>
          Phaser.Math.Distance.Between(this.player.x, this.player.y, first.x, first.y)
          - Phaser.Math.Distance.Between(this.player.x, this.player.y, second.x, second.y))
        .slice(0, BUG_HUNTER_CONFIG.effects.toolCatchCount);
      caught.forEach((defect) => this.collectDefect(defect));
      this.showPopup(formatBugHunterMessage("toolGood", { count: caught.length }), "good");
      return;
    }

    const effect = rollBadToolEffect();
    if (effect === "freeze") {
      this.freezeRemaining = BUG_HUNTER_CONFIG.effects.freezeSeconds;
      this.showPopup(formatBugHunterMessage("toolFreeze", {
        seconds: BUG_HUNTER_CONFIG.effects.freezeSeconds,
      }), "bad");
    } else {
      this.timeLeft = Math.max(0, this.timeLeft - BUG_HUNTER_CONFIG.effects.timePenaltySeconds);
      this.showPopup(formatBugHunterMessage("toolTime", {
        seconds: BUG_HUNTER_CONFIG.effects.timePenaltySeconds,
      }), "bad");
      if (this.timeLeft <= 0) this.finishGame(false);
    }
  }

  bumpPerson(person) {
    this.removeEntity(person, this.people);
    const added = BUG_HUNTER_CONFIG.effects.personAddedDefects;
    this.totalDefects += added;
    for (let index = 0; index < added; index += 1) this.spawnDefect();
    const revealed = this.revealHiddenDefects(BUG_HUNTER_CONFIG.effects.personRevealDefects);
    this.showPopup(formatBugHunterMessage("person", { added, revealed }), "neutral");
  }

  removeEntity(item, collection) {
    const entityIndex = this.entities.indexOf(item);
    if (entityIndex !== -1) this.entities.splice(entityIndex, 1);
    const collectionIndex = collection.indexOf(item);
    if (collectionIndex !== -1) collection.splice(collectionIndex, 1);
    item.view.destroy();
  }

  showPopup(message, tone) {
    this.tweens.killTweensOf(this.popupText);
    this.tweens.killTweensOf(this.popupPanel);
    this.popupText
      .setText(message)
      .setColor(tone === "good" ? "#c9f36a" : tone === "bad" ? "#ff9b83" : COLORS.cream)
      .setPosition(this.scale.width / 2, this.room.y + 30)
      .setAlpha(1)
      .setVisible(true);
    const bounds = this.popupText.getBounds();
    this.popupPanel.clear();
    this.popupPanel.fillStyle(0x070b09, 0.96);
    this.popupPanel.lineStyle(1, tone === "bad" ? COLORS.red : COLORS.acid, 0.78);
    this.popupPanel.fillRoundedRect(bounds.x - 12, bounds.y - 7, bounds.width + 24, bounds.height + 14, 7);
    this.popupPanel.strokeRoundedRect(bounds.x - 12, bounds.y - 7, bounds.width + 24, bounds.height + 14, 7);
    this.popupPanel.setVisible(true);
    this.tweens.add({
      targets: [this.popupText, this.popupPanel],
      alpha: 0,
      delay: 1450,
      duration: 300,
      onComplete: () => {
        this.popupText.setVisible(false);
        this.popupPanel.setVisible(false);
      },
    });
  }

  finishGame(won) {
    if (this.gameOver) return;
    this.gameOver = true;
    this.moveTarget = null;
    this.endTitle.setText(won ? "ROOM CLEARED" : "TIME'S UP");
    this.endSummary.setText(won
      ? `${formatBugHunterMessage("win")}\nSCORE ${this.score}`
      : `${formatBugHunterMessage("lose", { count: this.totalDefects - this.defectsCollected })}\nSCORE ${this.score}`);
    this.endShade.setVisible(true);
    this.endPanel.setVisible(true);
    this.endTitle.setVisible(true);
    this.endSummary.setVisible(true);
    this.updateEndButtons();
    const status = document.querySelector("#screen-reader-status");
    if (status) status.textContent = won ? "Bug Hunter complete. All defects collected." : "Bug Hunter over. The timer expired.";
  }

  updateEndButtons() {
    [this.menuButton].forEach((button) => {
      button.graphics.setDepth(24);
      button.zone.setDepth(25);
      button.text.setDepth(26);
    });
    [this.playAgainButton, this.resultMenuButton].forEach((button) => {
      button.visible = this.gameOver;
      button.graphics.setVisible(button.visible);
      button.zone.setVisible(button.visible);
      button.text.setVisible(button.visible);
      if (button.visible) this.drawButton(button);
      else button.zone.disableInteractive();
    });
  }

  updateHud() {
    this.defectHud.setText(`DEFECTS  ${this.defectsCollected} / ${this.totalDefects}`);
    this.scoreHud.setText(`SCORE  ${this.score}`);
    this.header
      .setText(this.frenzyStarted ? "FINAL FRENZY!" : "BUG HUNTER")
      .setColor(this.frenzyStarted ? "#ff8068" : COLORS.cream);
    this.timerHud
      .setText(`TIME  ${Math.ceil(this.timeLeft)}s`)
      .setColor(this.frenzyStarted ? "#ff8068" : COLORS.cream);
  }

  drawEndPanel(width, height) {
    if (!this.endPanel) return;
    const panelWidth = Math.min(470, width * 0.84);
    this.endPanel.clear();
    this.endPanel.fillStyle(0x0b120e, 0.98);
    this.endPanel.lineStyle(1, COLORS.acid, 0.8);
    this.endPanel.fillRoundedRect(width / 2 - panelWidth / 2, height / 2 - 115, panelWidth, 230, 12);
    this.endPanel.strokeRoundedRect(width / 2 - panelWidth / 2, height / 2 - 115, panelWidth, 230, 12);
  }

  roomContains(x, y) {
    return x >= this.room.x && x <= this.room.x + this.room.width
      && y >= this.room.y && y <= this.room.y + this.room.height;
  }

  isBlocked(x, y, radius) {
    return this.furniture?.some((item) =>
      x + radius > item.x && x - radius < item.x + item.width
      && y + radius > item.y && y - radius < item.y + item.height) ?? false;
  }
}
