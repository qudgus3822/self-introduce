// [변경: 2026-12-04 17:40, 김병현 수정] 닉네임으로 정해지는 오리지널 동물 아바타(곰·고양이·토끼·병아리·개구리·강아지)
// 화면(app.js)과 링크 미리보기 이미지(design/og.html)가 같이 쓴다. 마크업은 아래 상수로만 만들어지고 사용자 입력은 들어가지 않는다.
'use strict';

window.Avatar = (() => {
  const INK = '#4a3b36';
  const AVATAR_BG = ['#ffe4ec', '#e3f8ee', '#fff4cc', '#efe8ff', '#e2f1ff', '#ffe9dc'];

  /** 공통 얼굴: 눈·볼·입 (cy 는 눈 높이) */
  function face(cy, { mouth = true } = {}) {
    return `
      <circle cx="25" cy="${cy}" r="2.8" fill="${INK}"/><circle cx="26" cy="${cy - 1}" r=".9" fill="#fff"/>
      <circle cx="39" cy="${cy}" r="2.8" fill="${INK}"/><circle cx="40" cy="${cy - 1}" r=".9" fill="#fff"/>
      <ellipse cx="19.5" cy="${cy + 6}" rx="4" ry="2.4" fill="#ff9fb5" opacity=".7"/>
      <ellipse cx="44.5" cy="${cy + 6}" rx="4" ry="2.4" fill="#ff9fb5" opacity=".7"/>
      ${mouth ? `<path d="M29 ${cy + 5} q3 3 6 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : ''}`;
  }

  const ANIMALS = [
    // 곰
    () => `
      <circle cx="17" cy="21" r="8" fill="#c99a6e"/><circle cx="17" cy="21" r="4" fill="#e9bf96"/>
      <circle cx="47" cy="21" r="8" fill="#c99a6e"/><circle cx="47" cy="21" r="4" fill="#e9bf96"/>
      <circle cx="32" cy="38" r="20" fill="#ddb184"/>
      <ellipse cx="32" cy="45" rx="7.5" ry="5.5" fill="#f5e1c8"/>
      <ellipse cx="32" cy="42.5" rx="2.6" ry="1.9" fill="${INK}"/>
      ${face(35, { mouth: false })}
      <path d="M29.5 46 q2.5 2.5 5 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    // 고양이
    () => `
      <path d="M13 32 L15 11 L29 22 Z" fill="#f7b97a"/><path d="M17 26 L18 16 L25 22 Z" fill="#ffd9b5"/>
      <path d="M51 32 L49 11 L35 22 Z" fill="#f7b97a"/><path d="M47 26 L46 16 L39 22 Z" fill="#ffd9b5"/>
      <circle cx="32" cy="38" r="20" fill="#ffcf9f"/>
      <path d="M27 20 q5 4 10 0" stroke="#f0a35e" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${face(37)}
      <path d="M12 41 h7 M12 45 h7 M45 41 h7 M45 45 h7" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>`,
    // 토끼
    () => `
      <ellipse cx="24" cy="15" rx="5.5" ry="13" fill="#ffd3df"/><ellipse cx="24" cy="16" rx="2.6" ry="9" fill="#ffb0c5"/>
      <ellipse cx="40" cy="15" rx="5.5" ry="13" fill="#ffd3df"/><ellipse cx="40" cy="16" rx="2.6" ry="9" fill="#ffb0c5"/>
      <circle cx="32" cy="40" r="19" fill="#ffdfe8"/>
      ${face(38, { mouth: false })}
      <path d="M32 43 v2 M32 45 q-2.5 2 -4 0 M32 45 q2.5 2 4 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    // 병아리
    () => `
      <path d="M30 18 q-1 -7 3 -9 M33 18 q2 -6 6 -6" stroke="#f2c230" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="32" cy="38" r="20" fill="#ffe27a"/>
      ${face(36, { mouth: false })}
      <path d="M28.5 41 L35.5 41 L32 45.5 Z" fill="#ffa94d" stroke="#f08c2b" stroke-width="1" stroke-linejoin="round"/>`,
    // 개구리
    () => `
      <circle cx="21" cy="23" r="8.5" fill="#a6e09a"/><circle cx="43" cy="23" r="8.5" fill="#a6e09a"/>
      <ellipse cx="32" cy="41" rx="21" ry="17" fill="#a6e09a"/>
      <circle cx="21" cy="23" r="4.6" fill="#fff"/><circle cx="21" cy="23.5" r="2.8" fill="${INK}"/>
      <circle cx="43" cy="23" r="4.6" fill="#fff"/><circle cx="43" cy="23.5" r="2.8" fill="${INK}"/>
      <ellipse cx="18" cy="42" rx="4" ry="2.4" fill="#ff9fb5" opacity=".7"/>
      <ellipse cx="46" cy="42" rx="4" ry="2.4" fill="#ff9fb5" opacity=".7"/>
      <path d="M24 42 q8 6 16 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    // 강아지
    () => `
      <circle cx="32" cy="38" r="19.5" fill="#f6dcb8"/>
      <ellipse cx="14" cy="35" rx="6.5" ry="12.5" fill="#b98b62" transform="rotate(18 14 35)"/>
      <ellipse cx="50" cy="35" rx="6.5" ry="12.5" fill="#b98b62" transform="rotate(-18 50 35)"/>
      <ellipse cx="38" cy="30" rx="5" ry="4" fill="#e9c193"/>
      <ellipse cx="32" cy="44" rx="7" ry="5" fill="#fff3e2"/>
      <ellipse cx="32" cy="42" rx="2.6" ry="1.9" fill="${INK}"/>
      ${face(35, { mouth: false })}
      <path d="M29.5 45.5 q2.5 2.5 5 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  ];

  function hashOf(text) {
    let hash = 0;
    for (const char of text) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
    return hash;
  }

  /** 아바타 SVG 마크업 문자열 */
  function svg(seed, className = 'avatar') {
    const hash = hashOf(String(seed));
    return `
      <svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="32" fill="${AVATAR_BG[(hash >>> 3) % AVATAR_BG.length]}"/>
        <g transform="translate(0 3)">${ANIMALS[hash % ANIMALS.length]()}</g>
      </svg>`;
  }

  /** 아바타 SVG 요소 */
  function render(seed) {
    const wrap = document.createElement('span');
    wrap.innerHTML = svg(seed);
    return wrap.firstElementChild;
  }

  /** 동물 번호(0~5)를 직접 골라 그림. 미리보기 이미지용 */
  function byIndex(index, bgIndex = index, className = 'avatar') {
    return `
      <svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="32" fill="${AVATAR_BG[bgIndex % AVATAR_BG.length]}"/>
        <g transform="translate(0 3)">${ANIMALS[index % ANIMALS.length]()}</g>
      </svg>`;
  }

  return { svg, render, byIndex, count: ANIMALS.length };
})();
