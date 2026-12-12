import Phaser from "phaser";
import { createGameRound } from "../games/termsOfAgreement.js";

const COLORS = {
  acid: 0xc9f36a,
  cream: "#e7ebdf",
  muted: "#9da69b",
  dim: "#667064",
  panel: 0x0a100d,
  line: 0x465241,
  correct: 0xc9f36a,
  wrong: 0xf18a68,
};

export default class TermsOfAgreementScene extends Phaser.Scene {
  constructor() {
    super("TermsOfAgreement");
  }

  create() {
    this.atlas = this.add.image(0, 0, "field-atlas").setOrigin(0.5);
    this.shade = this.add.rectangle(0, 0, 1, 1, 0x030607, 0.56).setOrigin(0);
    this.ui = this.add.container(0, 0);
    this.scale.on("resize", this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", this.layout, this);
    });
    this.startNewGame();
  }

  startNewGame() {
    const { hand, questions } = createGameRound();
    this.hand = hand;
    this.questions = questions;
    this.roundIndex = 0;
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
    if (!this.ui || !this.hand) return;
    this.ui.removeAll(true);

    const { width, height } = this.scale;
    const margin = Math.max(20, Math.min(58, width * 0.05));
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
      this.renderRound(width, height, margin);
    }

    this.addText(margin, height - 17, "DEFINITIONS ADAPTED FROM THE MINISTRY OF TESTING GLOSSARY", {
      fontFamily: "Courier New, monospace",
      fontSize: width < 430 ? "7px" : "8px",
      color: COLORS.dim,
      letterSpacing: 0.6,
    });

    const status = document.querySelector("#screen-reader-status");
    if (status) {
      if (this.finished) {
        status.textContent = `Terms of Agreement complete. You scored ${this.score} out of 4.`;
      } else if (this.answered) {
        const answer = this.questions[this.roundIndex];
        const correct = this.selectedId === answer.id;
        status.textContent = `${correct ? "Correct" : "Not correct"}. The answer was ${answer.name}. Score ${this.score} out of 4.`;
      } else {
        status.textContent = `Terms of Agreement. Definition ${this.roundIndex + 1} of 4. ${this.questions[this.roundIndex].definition}`;
      }
    }
  }

  renderRound(width, height, margin) {
    const centerX = width / 2;
    const shortSide = Math.min(width, height);
    const roundLabelY = Math.max(90, height * 0.145);
    const panelTop = height * 0.215;
    const panelHeight = Math.min(142, Math.max(112, height * 0.18));
    const panelWidth = Math.min(780, width - margin * 2);
    const panelLeft = centerX - panelWidth / 2;

    this.addText(centerX, roundLabelY, "TERMS OF AGREEMENT", {
      fontSize: `${Math.min(29, Math.max(20, shortSide * 0.045))}px`,
      fontStyle: "bold",
      color: COLORS.cream,
      letterSpacing: 1.7,
    }, 0.5);
    this.addText(centerX, roundLabelY + 25, "DECODE THE DEFINITION. PICK THE RIGHT TERM.", {
      fontFamily: "Courier New, monospace",
      fontSize: width < 430 ? "8px" : "9px",
      color: COLORS.muted,
      letterSpacing: 1,
    }, 0.5);

    this.addText(panelLeft, panelTop - 15, `DEFINITION  ${String(this.roundIndex + 1).padStart(2, "0")} / 04`, {
      fontFamily: "Courier New, monospace",
      fontSize: "9px",
      color: COLORS.acid,
      letterSpacing: 1.2,
    });
    this.addText(panelLeft + panelWidth, panelTop - 15, `SCORE  ${this.score}`, {
      fontFamily: "Courier New, monospace",
      fontSize: "9px",
      color: COLORS.muted,
      letterSpacing: 1.2,
    }, 1);
    this.drawPanel(panelLeft, panelTop, panelWidth, panelHeight);

    const question = this.questions[this.roundIndex];
    this.addText(centerX, panelTop + 20, "WHICH TERM MATCHES?", {
      fontFamily: "Courier New, monospace",
      fontSize: "8px",
      color: COLORS.dim,
      letterSpacing: 1.5,
    }, 0.5);
    this.addText(centerX, panelTop + panelHeight * 0.61, question.definition, {
      fontSize: width < 430 ? "13px" : "15px",
      color: COLORS.cream,
      align: "center",
      lineSpacing: 3,
      wordWrap: { width: panelWidth - 44 },
    }, 0.5);
    const sourceLink = this.addText(panelLeft + panelWidth - 12, panelTop + panelHeight - 9, "GLOSSARY SOURCE ↗", {
      fontFamily: "Courier New, monospace",
      fontSize: "7px",
      color: COLORS.muted,
      letterSpacing: 0.5,
    }, 1, 1).setInteractive({ useHandCursor: true });
    sourceLink.on("pointerdown", () => window.open(question.source, "_blank", "noopener,noreferrer"));

    const columns = width >= 900 ? 3 : 2;
    const rows = Math.ceil(this.hand.length / columns);
    const gapX = width < 430 ? 10 : 12;
    const gapY = 10;
    const cardsTop = panelTop + panelHeight + 34;
    const availableWidth = width - margin * 2;
    const cardWidth = (availableWidth - gapX * (columns - 1)) / columns;
    const availableHeight = Math.max(0, height - cardsTop - 104);
    const cardHeight = Math.max(56, Math.min(92, (availableHeight - gapY * (rows - 1)) / rows));
    const cardsBottom = cardsTop + rows * cardHeight + (rows - 1) * gapY;

    this.addText(margin, cardsTop - 15, "YOUR HAND  /  06 TERMS", {
      fontFamily: "Courier New, monospace",
      fontSize: "9px",
      color: COLORS.muted,
      letterSpacing: 1.1,
    });

    this.hand.forEach((term, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = margin + column * (cardWidth + gapX);
      const y = cardsTop + row * (cardHeight + gapY);
      this.renderCard(term, index, x, y, cardWidth, cardHeight, question);
    });

    if (this.answered) {
      const correct = this.selectedId === question.id;
      const message = correct ? "CORRECT — WELL SPOTTED." : `NOT QUITE — ${question.name} WAS THE MATCH.`;
      this.addText(centerX, cardsBottom + 18, message, {
        fontFamily: "Courier New, monospace",
        fontSize: width < 430 ? "8px" : "10px",
        fontStyle: "bold",
        color: correct ? "#c9f36a" : "#f18a68",
        letterSpacing: 0.8,
      }, 0.5);
      const buttonY = Math.min(cardsBottom + 57, height - 53);
      this.addButton(centerX, buttonY, Math.min(252, width - margin * 2), 38,
        this.roundIndex === 3 ? "VIEW FINAL SCORE  →" : "NEXT DEFINITION  →",
        () => this.advance(), "primary");
    }
  }

  renderCard(term, index, x, y, width, height, question) {
    const selected = this.selectedId === term.id;
    const isAnswer = this.answered && term.id === question.id;
    const isWrongChoice = this.answered && selected && !isAnswer;
    let fill = 0x0b120e;
    let stroke = 0x4a5945;
    let textColor = COLORS.cream;

    if (isAnswer) {
      fill = 0x202e19;
      stroke = COLORS.correct;
    } else if (isWrongChoice) {
      fill = 0x321f19;
      stroke = COLORS.wrong;
      textColor = "#f4b39c";
    } else if (this.answered) {
      fill = 0x0a0e0b;
      stroke = 0x303a2e;
      textColor = COLORS.dim;
    }

    const graphics = this.add.graphics();
    graphics.fillStyle(fill, 0.96);
    graphics.fillRoundedRect(x, y, width, height, 8);
    graphics.lineStyle(1, stroke, this.answered ? 0.95 : 0.75);
    graphics.strokeRoundedRect(x, y, width, height, 8);
    this.ui.add(graphics);

    this.addText(x + 12, y + 9, String(index + 1).padStart(2, "0"), {
      fontFamily: "Courier New, monospace",
      fontSize: "8px",
      color: this.answered && !isAnswer && !isWrongChoice ? COLORS.dim : "#94a27f",
    });
    this.addText(x + width / 2, y + height / 2 + 5, term.name, {
      fontSize: `${Math.min(16, Math.max(11, width * 0.064))}px`,
      fontStyle: "bold",
      color: textColor,
      align: "center",
      wordWrap: { width: width - 22 },
    }, 0.5);

    if (!this.answered) {
      const zone = this.add.zone(x + width / 2, y + height / 2, width, height)
        .setInteractive({ useHandCursor: true });
      zone.on("pointerover", () => {
        graphics.clear();
        graphics.fillStyle(0x192316, 1);
        graphics.fillRoundedRect(x, y, width, height, 8);
        graphics.lineStyle(1, COLORS.acid, 1);
        graphics.strokeRoundedRect(x, y, width, height, 8);
      });
      zone.on("pointerout", () => {
        graphics.clear();
        graphics.fillStyle(fill, 0.96);
        graphics.fillRoundedRect(x, y, width, height, 8);
        graphics.lineStyle(1, stroke, 0.75);
        graphics.strokeRoundedRect(x, y, width, height, 8);
      });
      zone.on("pointerdown", () => this.selectTerm(term));
      this.ui.add(zone);
    }
  }

  selectTerm(term) {
    if (this.answered || this.finished) return;
    this.selectedId = term.id;
    this.answered = true;
    if (term.id === this.questions[this.roundIndex].id) this.score += 1;
    this.render();
  }

  advance() {
    if (this.roundIndex === this.questions.length - 1) {
      this.finished = true;
    } else {
      this.roundIndex += 1;
      this.selectedId = null;
      this.answered = false;
    }
    this.render();
  }

  renderResults(width, height) {
    const centerX = width / 2;
    const centerY = height / 2;
    this.addText(centerX, centerY - 112, "TERMS OF AGREEMENT", {
      fontFamily: "Courier New, monospace",
      fontSize: "10px",
      color: COLORS.acid,
      letterSpacing: 2,
    }, 0.5);
    this.addText(centerX, centerY - 63, "ROUND COMPLETE", {
      fontSize: `${Math.min(38, Math.max(28, width * 0.07))}px`,
      fontStyle: "bold",
      color: COLORS.cream,
    }, 0.5);
    this.addText(centerX, centerY + 18, `${this.score} / 4`, {
      fontSize: `${Math.min(74, Math.max(56, width * 0.14))}px`,
      fontStyle: "bold",
      color: "#c9f36a",
    }, 0.5);
    this.addText(centerX, centerY + 84, "CORRECT DEFINITIONS", {
      fontFamily: "Courier New, monospace",
      fontSize: "9px",
      color: COLORS.muted,
      letterSpacing: 1.4,
    }, 0.5);
    this.addButton(centerX, centerY + 145, Math.min(220, width - 48), 42, "PLAY AGAIN  ↻", () => {
      this.startNewGame();
    }, "primary");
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

  drawPanel(x, y, width, height) {
    const graphics = this.add.graphics();
    graphics.fillStyle(COLORS.panel, 0.94);
    graphics.fillRoundedRect(x, y, width, height, 10);
    graphics.lineStyle(1, COLORS.line, 0.85);
    graphics.strokeRoundedRect(x, y, width, height, 10);
    graphics.lineStyle(1, COLORS.acid, 0.85);
    graphics.beginPath();
    graphics.moveTo(x, y + 20);
    graphics.lineTo(x, y);
    graphics.lineTo(x + 20, y);
    graphics.moveTo(x + width - 20, y);
    graphics.lineTo(x + width, y);
    graphics.lineTo(x + width, y + 20);
    graphics.strokePath();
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

  addButton(x, y, width, height, label, onClick, variant = "primary") {
    const graphics = this.add.graphics();
    const zone = this.add.zone(x, y, width, height).setInteractive({ useHandCursor: true });
    const text = this.add.text(x, y, label, {
      fontFamily: "Courier New, monospace",
      fontSize: width < 180 ? "8px" : "10px",
      fontStyle: "bold",
      color: variant === "primary" ? "#10170c" : COLORS.cream,
      letterSpacing: 0.8,
    }).setOrigin(0.5);

    const draw = (hovered = false) => {
      graphics.clear();
      const primary = variant === "primary";
      const fill = primary
        ? (hovered ? 0xd9ff8a : COLORS.acid)
        : (hovered ? 0x202a1c : 0x0b100d);
      const stroke = primary ? COLORS.acid : COLORS.line;
      graphics.fillStyle(fill, 0.96);
      graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 7);
      graphics.lineStyle(1, stroke, 0.9);
      graphics.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 7);
    };

    draw();
    zone.on("pointerover", () => draw(true));
    zone.on("pointerout", () => draw());
    zone.on("pointerdown", onClick);
    this.ui.add([graphics, zone, text]);
  }
}
