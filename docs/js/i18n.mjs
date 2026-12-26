// 日本語と英語の切り替え
const q = new URLSearchParams(location.search).get('lang');
export let lang = q ?? localStorage.getItem('kiranaide-lang') ?? 'ja';
export const L = (ja, en) => lang === 'ja' ? ja : en;
export const toggle = () => { lang = lang === 'ja' ? 'en' : 'ja'; localStorage.setItem('kiranaide-lang', lang); };
