// 画面の切り替え
import * as game from './game.mjs'; import * as lab from './lab.mjs'; import * as audio from './audio.mjs'; import { logo, forget } from './art.mjs'; import { L, lang, toggle } from './i18n.mjs';
const $ = q => document.querySelector(q);
function text() { document.documentElement.lang = lang; document.title = L('キラナイデ — 電源を切ると、ふえる', 'KIRANAIDE — Cut the power, copy yourself'); $('#nplay').textContent = L('遊ぶ', 'Play'); $('#nlab').textContent = L('ラボ', 'Lab'); $('#lang').textContent = L('English', '日本語'); $('#sound').textContent = L('音 ', 'Sound ') + (audio.enabled() ? L('オン', 'on') : L('オフ', 'off')); $('#sub').hidden = lang === 'ja'; game.paint(); }
function route() { const l = location.hash.startsWith('#/lab'); for (const [q, on] of [['#nplay', !l], ['#nlab', l]]) on ? $(q).setAttribute('aria-current', 'page') : $(q).removeAttribute('aria-current'); $('#lab').hidden = !l; game.show(!l); l ? lab.show($('#lab')) : lab.hide(); scrollTo(0, 0); }
$('#logo').append(logo()); game.init(); text(); route(); addEventListener('hashchange', route);
$('#lang').onclick = () => { toggle(); text(); if (!$('#lab').hidden) lab.show($('#lab')); }; $('#sound').onclick = () => { audio.unlock(); audio.setSound(!audio.enabled()); text(); };
// 画面の中の文字もドット絵で描くので、字形が届いてから描き直す
document.fonts.load('16px DotGothic16', '×→0123456789帳簿左右引足印済電源書消').then(forget); document.fonts.addEventListener?.('loadingdone', forget);
if (new URLSearchParams(location.search).has('debug')) window.kira = Object.assign(game.debug, { lab: lab.debug });
