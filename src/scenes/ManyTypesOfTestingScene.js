import Phaser from "phaser";
import {
  createTestingTypeQuestions,
  TESTING_TYPE_QUESTION_COUNT,
  TESTING_TYPES,
} from "../games/testingTypes.js";

const COLORS = {
  acid: 0xc9f36a,
  acidText: "#c9f36a",
  cream: "#e7ebdf",
  muted: "#9da69b",
  dim: "#667064",
  panel: 0x0a100d,
  line: 0x465241,
  red: 0xf18a68,
};

export default class ManyTypesOfTestingScene extends Phaser.Scene {
  constructor() {
    super("ManyTypesOfTesting");
  }

  create() {
    this.atlas = this.add.image(0, 0, "field-atlas").setOrigin(0.5);
    this.shade = this.add.rectangle(0, 0, 1, 1, 0x030607, 0.56).setOrigin(0);
    this.ui = this.add.container(0, 0);
    this.startGame();

    this.scale.on("resize", this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", this.layout, this);
    });
  }

  startGame() {
    this.questions = createTestingTypeQuestions();
    this.questionIndex = 0;
    this.score = 0;
    this.selectedId = null;
    this.answered = false;
    this.finished = false;
    this.render();
  }

  layout() {
    if (!this.ui) return;
    const { width, height } = this.scale;
    const source = this.textures.get("field-atlas").getSourceImage();
    this.atlas.setPosition(width / 2, height / 2).setScale(
      Math.max(width / source.width, height / source.height),
    );
    this.shade.setSize(width, height);
    this.render();
  }

  render() {
    if (!this.ui || !this.questions) return;
    this.ui.removeAll(true);

    const { width, height } = this.scale;
    const margin = Math.max(18, Math.min(54, width * 0.05));
    this.drawFrame(margin, width, height);
    this.addText(margin, margin + 8, "TESTING VIBES", {
      fontSize: "12px",
      fontStyle: "bold",
      color: COLORS.cream,
      letterSpacing: 2,
    });
    this.addButton(width - margin - 66, margin + 22, 132, 34, "← MAIN MENU", () => {
      this.scene.start("MainMenu");
    }, "quiet");

    if (this.finished) {
      this.renderResults(width, height);
    } else {
      this.renderQuestion(width, height, margin);
    }

    this.addText(margin, height - 17,
      `ORIGINAL VISUAL CLUES  /  ${TESTING_TYPES.length} TYPES  ·  ${TESTING_TYPE_QUESTION_COUNT} QUESTIONS`, {
      fontFamily: "Courier New, monospace",
      fontSize: width < 430 ? "7px" : "8px",
      color: COLORS.dim,
      letterSpacing: 0.6,
    });

    const status = document.querySelector("#screen-reader-status");
    if (status) {
      if (this.finished) {
        status.textContent = `The Many Types of Testing complete. You scored ${this.score} out of ${this.questions.length}.`;
      } else {
        const question = this.questions[this.questionIndex];
        const result = this.answered
          ? `${this.selectedId === question.answer.id ? "Correct" : `Not correct. The answer was ${question.answer.name}.`}`
          : "Choose the testing type shown in the illustration.";
        status.textContent = `Question ${this.questionIndex + 1} of ${this.questions.length}. ${result} Choices: ${question.options.map((option) => option.name).join(", ")}. Score ${this.score}.`;
      }
    }
  }

  renderQuestion(width, height, margin) {
    const centerX = width / 2;
    const shortSide = Math.min(width, height);
    const question = this.questions[this.questionIndex];
    const headerY = Math.max(76, height * 0.13);
    this.addText(centerX, headerY, "THE MANY TYPES OF TESTING", {
      fontSize: `${Math.min(27, Math.max(18, shortSide * 0.045))}px`,
      fontStyle: "bold",
      color: COLORS.cream,
      letterSpacing: 1.2,
    }, 0.5);
    this.addText(centerX, headerY + 23, "WHICH TESTING TYPE DOES THIS PICTURE REPRESENT?", {
      fontFamily: "Courier New, monospace",
      fontSize: width < 430 ? "7px" : "9px",
      color: COLORS.muted,
      letterSpacing: 0.7,
    }, 0.5);

    const metaY = headerY + 52;
    this.addText(margin, metaY, `QUESTION  ${String(this.questionIndex + 1).padStart(2, "0")} / ${this.questions.length}`, {
      fontFamily: "Courier New, monospace",
      fontSize: width < 430 ? "8px" : "9px",
      color: COLORS.acid,
      letterSpacing: 0.8,
    });
    this.addText(width - margin, metaY, `SCORE  ${this.score}`, {
      fontFamily: "Courier New, monospace",
      fontSize: width < 430 ? "8px" : "9px",
      color: COLORS.muted,
      letterSpacing: 0.8,
    }, 1);

    const imageWidth = Math.min(680, width - margin * 2);
    const imageHeight = Math.min(260, Math.max(168, height * 0.33));
    const imageTop = metaY + 20;
    this.drawIllustration(question.answer.illustration, centerX, imageTop, imageWidth, imageHeight);

    const columns = width >= 860 ? 4 : 2;
    const gapX = width < 430 ? 8 : 12;
    const gapY = 8;
    const buttonWidth = (width - margin * 2 - gapX * (columns - 1)) / columns;
    const buttonHeight = width < 430 ? 52 : 58;
    const buttonsTop = imageTop + imageHeight + 15;
    const rowCount = Math.ceil(question.options.length / columns);
    const buttonsBottom = buttonsTop + rowCount * buttonHeight + (rowCount - 1) * gapY;

    question.options.forEach((option, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = margin + column * (buttonWidth + gapX);
      const y = buttonsTop + row * (buttonHeight + gapY);
      const state = this.getOptionState(option, question);
      this.addButton(x + buttonWidth / 2, y + buttonHeight / 2, buttonWidth, buttonHeight,
        option.name, () => this.selectOption(option), state);
    });

    if (this.answered) {
      const isCorrect = this.selectedId === question.answer.id;
      const feedbackY = buttonsBottom + (width < 430 ? 19 : 23);
      this.addText(centerX, feedbackY,
        isCorrect ? "CORRECT — WELL SPOTTED." : `THE PICTURE SHOWS ${question.answer.name.toUpperCase()}.`,
        {
          fontFamily: "Courier New, monospace",
          fontSize: width < 430 ? "8px" : "10px",
          fontStyle: "bold",
          color: isCorrect ? COLORS.acidText : COLORS.red,
          align: "center",
          letterSpacing: 0.5,
          wordWrap: { width: width - margin * 2 },
        }, 0.5);
      const nextY = Math.min(buttonsBottom + 66, height - margin - 31);
      this.addButton(centerX, nextY, Math.min(260, width - margin * 2), 38,
        this.questionIndex === this.questions.length - 1 ? "VIEW FINAL SCORE  →" : "NEXT PICTURE  →",
        () => this.advance(), "primary");
    }
  }

  getOptionState(option, question) {
    if (!this.answered) return "quiet";
    if (option.id === question.answer.id) return "correct";
    if (option.id === this.selectedId) return "wrong";
    return "disabled";
  }

  selectOption(option) {
    if (this.answered || this.finished) return;
    const question = this.questions[this.questionIndex];
    this.selectedId = option.id;
    this.answered = true;
    if (option.id === question.answer.id) this.score += 1;
    this.render();
  }

  advance() {
    if (this.questionIndex === this.questions.length - 1) {
      this.finished = true;
    } else {
      this.questionIndex += 1;
      this.selectedId = null;
      this.answered = false;
    }
    this.render();
  }

  renderResults(width, height) {
    const centerX = width / 2;
    const centerY = height / 2;
    this.addText(centerX, centerY - 112, "THE MANY TYPES OF TESTING", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: COLORS.acid,
      letterSpacing: 1.6,
    }, 0.5);
    this.addText(centerX, centerY - 61, "QUIZ COMPLETE", {
      fontSize: `${Math.min(38, Math.max(27, width * 0.07))}px`,
      fontStyle: "bold",
      color: COLORS.cream,
    }, 0.5);
    this.addText(centerX, centerY + 16, `${this.score} / ${this.questions.length}`, {
      fontSize: `${Math.min(72, Math.max(54, width * 0.14))}px`,
      fontStyle: "bold",
      color: COLORS.acidText,
    }, 0.5);
    this.addText(centerX, centerY + 79, "PICTURES IDENTIFIED", {
      fontFamily: "Courier New, monospace",
      fontSize: "9px",
      color: COLORS.muted,
      letterSpacing: 1.2,
    }, 0.5);
    this.addButton(centerX, centerY + 143, Math.min(220, width - 48), 42,
      "PLAY AGAIN  ↻", () => this.startGame(), "primary");
  }

  drawIllustration(illustration, centerX, top, width, height) {
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.panel, 0.96);
    panel.fillRoundedRect(centerX - width / 2, top, width, height, 12);
    panel.lineStyle(1, COLORS.line, 0.9);
    panel.strokeRoundedRect(centerX - width / 2, top, width, height, 12);
    panel.lineStyle(1, COLORS.acid, 0.55);
    panel.beginPath();
    panel.moveTo(centerX - width / 2, top + 18);
    panel.lineTo(centerX - width / 2, top);
    panel.lineTo(centerX - width / 2 + 18, top);
    panel.moveTo(centerX + width / 2 - 18, top);
    panel.lineTo(centerX + width / 2, top);
    panel.lineTo(centerX + width / 2, top + 18);
    panel.strokePath();
    this.ui.add(panel);

    const scale = Math.min(width / 360, (height - 18) / 220);
    const graphics = this.add.graphics()
      .setPosition(centerX, top + height / 2)
      .setScale(scale);
    this.drawPicture(graphics, illustration);
    this.ui.add(graphics);
  }

  drawPicture(graphics, illustration) {
    const acid = COLORS.acid;
    const cream = 0xe7ebdf;
    const muted = 0x718264;
    const orange = 0xf18a68;
    const fillBox = (x, y, width, height, fill, stroke = acid) => {
      graphics.fillStyle(fill, 0.94);
      graphics.fillRoundedRect(x, y, width, height, 7);
      graphics.lineStyle(2, stroke, 0.9);
      graphics.strokeRoundedRect(x, y, width, height, 7);
    };
    const line = (x1, y1, x2, y2, color = acid, thickness = 3) => {
      graphics.lineStyle(thickness, color, 0.95);
      graphics.beginPath();
      graphics.moveTo(x1, y1);
      graphics.lineTo(x2, y2);
      graphics.strokePath();
    };
    const circle = (x, y, radius, color = acid, fill = false) => {
      if (fill) {
        graphics.fillStyle(color, 1);
        graphics.fillCircle(x, y, radius);
      } else {
        graphics.lineStyle(3, color, 0.95);
        graphics.strokeCircle(x, y, radius);
      }
    };
    const check = (x, y, size = 1, color = acid) => {
      line(x - 18 * size, y, x - 5 * size, y + 13 * size, color, 4);
      line(x - 5 * size, y + 13 * size, x + 20 * size, y - 16 * size, color, 4);
    };
    const server = (x, y, color = acid) => {
      fillBox(x - 38, y - 45, 76, 90, 0x142017, color);
      [-24, 0, 24].forEach((offset) => {
        line(x - 24, y + offset, x + 18, y + offset, muted, 3);
        circle(x + 25, y + offset, 3, color, true);
      });
    };
    const person = (x, y, color = cream) => {
      circle(x, y - 24, 11, color, true);
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(x - 10, y - 9, 20, 38, 7);
      line(x - 5, y + 27, x - 12, y + 43, color, 4);
      line(x + 5, y + 27, x + 12, y + 43, color, 4);
    };
    const screen = (x, y, width, height, accent = acid) => {
      fillBox(x - width / 2, y - height / 2, width, height, 0x121a14, accent);
      line(x - width / 2 + 12, y - height / 2 + 16, x + width / 2 - 12, y - height / 2 + 16, muted, 2);
      line(x - width / 2 + 12, y - height / 2 + 30, x + width / 2 - 30, y - height / 2 + 30, accent, 2);
    };

    switch (illustration) {
      case "split":
        screen(-64, 0, 118, 100, acid);
        screen(64, 0, 118, 100, orange);
        circle(-64, -2, 14, acid);
        check(-64, -2, 0.5);
        circle(64, -2, 14, orange);
        line(54, -12, 74, 8, orange, 3);
        line(74, -12, 54, 8, orange, 3);
        break;
      case "criteria":
        fillBox(-64, -82, 128, 164, 0x152018);
        for (let index = 0; index < 3; index += 1) {
          const y = -42 + index * 44;
          fillBox(-44, y - 11, 22, 22, 0x0b120e);
          if (index < 2) check(-33, y, 0.35);
          line(-8, y, 45, y, muted, 4);
        }
        break;
      case "accessibility":
        fillBox(-78, -82, 156, 164, 0x152018);
        circle(0, -49, 9, acid, true);
        line(0, -35, 0, 13, cream, 6);
        line(-34, -17, 34, -17, cream, 6);
        line(0, 11, -27, 51, cream, 6);
        line(0, 11, 27, 51, cream, 6);
        break;
      case "pipeline":
        [-118, 0, 118].forEach((x, index) => {
          fillBox(x - 38, -30, 76, 60, 0x152018);
          circle(x, 0, 9, index === 2 ? acid : cream);
          if (index < 2) line(x + 40, 0, x + 76, 0, acid, 3);
        });
        check(118, -2, 0.45);
        break;
      case "unit":
        fillBox(-60, -64, 120, 128, 0x152018);
        line(-30, -30, 30, -30, muted, 4);
        line(-30, -2, 30, -2, muted, 4);
        line(-30, 26, 10, 26, muted, 4);
        circle(95, 0, 31, acid);
        check(95, 0, 0.65);
        break;
      case "blackBox":
        graphics.fillStyle(0x030504, 1);
        graphics.fillRoundedRect(-68, -58, 136, 116, 10);
        graphics.lineStyle(3, cream, 0.9);
        graphics.strokeRoundedRect(-68, -58, 136, 116, 10);
        line(-118, -80, -77, -39, acid, 5);
        circle(-130, -92, 24, acid);
        line(74, 0, 130, 0, orange, 4);
        circle(142, 0, 8, orange, true);
        break;
      case "devices":
        screen(0, -2, 154, 104);
        fillBox(-131, -34, 40, 74, 0x152018, cream);
        fillBox(91, -60, 58, 116, 0x152018, acid);
        circle(-131, 43, 3, cream, true);
        circle(91, 47, 3, acid, true);
        break;
      case "explore":
        line(-125, 53, -75, 12, muted);
        line(-75, 12, -28, 38, muted);
        line(-28, 38, 28, -24, muted);
        line(28, -24, 85, 10, muted);
        [-125, -75, -28, 28, 85].forEach((x, index) =>
          circle(x, [53, 12, 38, -24, 10][index], 7, index === 3 ? orange : acid, true));
        circle(42, -45, 25, cream);
        line(59, -27, 86, 0, cream, 5);
        break;
      case "load":
        [-90, 0, 90].forEach((x) => person(x, -49, cream));
        server(0, 61);
        [-73, 0, 73].forEach((x) => line(x, 15, x * 0.3, 5, orange, 3));
        break;
      case "localize":
        circle(-40, 0, 78, acid);
        graphics.lineStyle(2, muted, 0.9);
        graphics.strokeEllipse(-40, 0, 76, 152);
        line(-116, 0, 36, 0, muted, 2);
        line(-108, -32, 28, -32, muted, 2);
        line(-108, 32, 28, 32, muted, 2);
        screen(103, 0, 90, 80, cream);
        break;
      case "security":
        graphics.fillStyle(0x142017, 1);
        graphics.lineStyle(3, acid, 1);
        graphics.beginPath();
        graphics.moveTo(0, -92);
        graphics.lineTo(72, -62);
        graphics.lineTo(62, 18);
        graphics.lineTo(0, 86);
        graphics.lineTo(-62, 18);
        graphics.lineTo(-72, -62);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        circle(0, -15, 15, orange);
        line(0, 1, 0, 38, orange, 5);
        break;
      case "performance":
        graphics.lineStyle(8, muted, 0.8);
        graphics.beginPath();
        graphics.arc(0, 45, 98, Math.PI, Math.PI * 2, false);
        graphics.strokePath();
        [-80, -40, 0, 40, 80].forEach((offset) => {
          const radians = (offset / 180) * Math.PI;
          const x1 = Math.sin(radians) * 80;
          const y1 = 45 - Math.cos(radians) * 80;
          const x2 = Math.sin(radians) * 96;
          const y2 = 45 - Math.cos(radians) * 96;
          line(x1, y1, x2, y2, acid, 3);
        });
        line(0, 45, 62, -21, orange, 5);
        circle(0, 45, 10, cream, true);
        break;
      case "regression":
        circle(0, 0, 51, orange);
        graphics.fillStyle(orange, 1);
        graphics.fillEllipse(0, 0, 35, 44);
        line(0, -23, 0, 23, 0x301b16, 3);
        line(-38, -55, -62, -78, acid, 4);
        line(-62, -78, -31, -79, acid, 4);
        line(-62, -78, -54, -47, acid, 4);
        line(70, 0, 125, 0, acid, 4);
        break;
      case "sanity":
        circle(0, 0, 74, acid);
        check(0, 0, 1.8);
        line(-129, -57, -91, -57, muted, 4);
        line(91, 57, 129, 57, muted, 4);
        break;
      case "soak":
        server(-32, 3);
        circle(94, -54, 36, cream);
        line(94, -54, 94, -78, acid, 4);
        line(94, -54, 114, -42, acid, 4);
        graphics.lineStyle(3, 0x7bd2bf, 0.9);
        graphics.beginPath();
        graphics.moveTo(-92, 69);
        graphics.lineTo(-62, 59);
        graphics.lineTo(-30, 69);
        graphics.lineTo(1, 59);
        graphics.lineTo(31, 69);
        graphics.lineTo(62, 59);
        graphics.lineTo(92, 69);
        graphics.strokePath();
        break;
      case "smoke":
        screen(0, 22, 140, 90);
        circle(-34, -60, 19, muted, true);
        circle(-2, -79, 24, muted, true);
        circle(31, -58, 17, muted, true);
        check(0, 15, 0.7);
        break;
      case "stress":
        server(0, 24, orange);
        line(-86, -91, -86, -46, orange, 6);
        line(86, -91, 86, -46, orange, 6);
        line(-98, -56, -86, -44, orange, 6);
        line(-74, -56, -86, -44, orange, 6);
        line(74, -56, 86, -44, orange, 6);
        line(98, -56, 86, -44, orange, 6);
        line(-118, 94, 118, 94, cream, 5);
        break;
      case "integration":
        [[-92, -42], [92, -42], [0, 52]].forEach(([x, y]) =>
          fillBox(x - 36, y - 28, 72, 56, 0x152018));
        line(-54, -14, -20, 28, acid, 4);
        line(54, -14, 20, 28, acid, 4);
        line(-55, -42, 55, -42, acid, 4);
        circle(0, -42, 7, cream, true);
        break;
      case "acceptance":
        person(-70, 5, cream);
        screen(75, -14, 120, 90);
        check(75, -12, 0.75);
        line(-30, 50, 20, 50, muted, 3);
        break;
      case "whiteBox":
        fillBox(-82, -76, 164, 152, 0x102017, cream);
        [-42, 0, 42].forEach((y) => line(-57, y, 57, y, muted, 2));
        [-45, 0, 45].forEach((x) => circle(x, 0, 8, acid, true));
        line(-45, -42, -45, -8, acid, 3);
        line(0, -28, 0, -8, acid, 3);
        line(45, 8, 45, 30, acid, 3);
        circle(-45, -42, 6, cream);
        circle(45, 30, 6, cream);
        break;
      default:
        throw new Error(`Unknown testing illustration: ${illustration}`);
    }
  }

  drawFrame(margin, width, height) {
    const graphics = this.add.graphics();
    graphics.lineStyle(1, 0xb9c996, 0.24);
    graphics.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
    graphics.lineStyle(1, COLORS.acid, 0.62);
    const size = 9;
    [
      [margin, margin, 1, 1],
      [width - margin, margin, -1, 1],
      [margin, height - margin, 1, -1],
      [width - margin, height - margin, -1, -1],
    ].forEach(([x, y, dx, dy]) => {
      graphics.beginPath();
      graphics.moveTo(x, y + dy * size);
      graphics.lineTo(x, y);
      graphics.lineTo(x + dx * size, y);
      graphics.strokePath();
    });
    this.ui.add(graphics);
  }

  addText(x, y, text, style, originX = 0, originY = 0) {
    const item = this.add.text(x, y, text, {
      fontFamily: "Arial, sans-serif",
      fontSize: "12px",
      color: COLORS.cream,
      ...style,
    }).setOrigin(originX, originY);
    this.ui.add(item);
    return item;
  }

  addButton(x, y, width, height, label, onClick, variant = "quiet") {
    const graphics = this.add.graphics();
    const zone = this.add.zone(x, y, width, height);
    const text = this.add.text(x, y, label, {
      fontFamily: "Courier New, monospace",
      fontSize: width < 180 ? (this.scale.width < 430 ? "8px" : "9px") : "10px",
      fontStyle: "bold",
      color: variant === "primary" ? "#10170c" : COLORS.cream,
      align: "center",
      wordWrap: { width: width - 18 },
      letterSpacing: 0.4,
    }).setOrigin(0.5);

    const draw = (hovered = false) => {
      const primary = variant === "primary";
      let fill = primary ? (hovered ? 0xd9ff8a : COLORS.acid) : (hovered ? 0x202a1c : 0x0b100d);
      let stroke = primary ? COLORS.acid : COLORS.line;
      if (variant === "correct") {
        fill = 0x202e19;
        stroke = COLORS.acid;
      } else if (variant === "wrong") {
        fill = 0x321f19;
        stroke = COLORS.red;
      } else if (variant === "disabled") {
        fill = 0x0a0e0b;
        stroke = 0x303a2e;
      }
      graphics.clear();
      graphics.fillStyle(fill, 0.96);
      graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 7);
      graphics.lineStyle(1, stroke, 0.9);
      graphics.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 7);
      text.setColor(primary ? "#10170c" : variant === "disabled" ? COLORS.dim : COLORS.cream);
    };

    draw();
    if (variant === "quiet" || variant === "primary") {
      zone.setInteractive({ useHandCursor: true });
      zone.on("pointerover", () => draw(true));
      zone.on("pointerout", () => draw());
      zone.on("pointerdown", onClick);
    }
    this.ui.add([graphics, zone, text]);
  }
}
