import Phaser from "phaser";
import "./styles.css";
import LoadingScene from "./scenes/LoadingScene.js";
import MainMenuScene from "./scenes/MainMenuScene.js";
import TermsOfAgreementScene from "./scenes/TermsOfAgreementScene.js";
import BugHunterScene from "./scenes/BugHunterScene.js";
import ManyTypesOfTestingScene from "./scenes/ManyTypesOfTestingScene.js";

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#05080a",
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    roundPixels: true,
  },
  scene: [LoadingScene, MainMenuScene, TermsOfAgreementScene, BugHunterScene, ManyTypesOfTestingScene],
});
