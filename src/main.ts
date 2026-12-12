import { GameEngine } from './game/engine';
import { App } from './ui/app';
import './style.css';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing #app');

const game = new GameEngine();
new App(root, game);

// Expose for manual testing / debugging in the browser console
declare global {
  interface Window {
    __cutepets?: GameEngine;
  }
}
window.__cutepets = game;
