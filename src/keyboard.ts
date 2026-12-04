// [변경: 2026-12-04 17:13, 김병현 수정] 한글을 두벌식 자판의 영문 키 입력으로 바꾸는 변환기 최초 작성
// 예: '관악' → 'rhksdkr' (한/영 전환을 잊고 입력한 경우)

/** 초성 19자 */
const INITIALS = ['r', 'R', 's', 'e', 'E', 'f', 'a', 'q', 'Q', 't', 'T', 'd', 'w', 'W', 'c', 'z', 'x', 'v', 'g'];

/** 중성 21자 */
const MEDIALS = [
  'k', 'o', 'i', 'O', 'j', 'p', 'u', 'P', 'h', 'hk', 'ho',
  'hl', 'y', 'n', 'nj', 'np', 'nl', 'b', 'm', 'ml', 'l',
];

/** 종성 28자(받침 없음 포함) */
const FINALS = [
  '', 'r', 'R', 'rt', 's', 'sw', 'sg', 'e', 'f', 'fr', 'fa', 'fq', 'ft', 'fx',
  'fv', 'fg', 'a', 'q', 'qt', 't', 'T', 'd', 'w', 'c', 'z', 'x', 'v', 'g',
];

const SYLLABLE_BASE = 0xac00;
const SYLLABLE_LAST = 0xd7a3;

/** 완성형 한글 음절을 두벌식 영문 키로 바꾼다. 한글이 아닌 글자는 그대로 둔다 */
export function toDubeolsikKeys(text: string): string {
  let result = '';
  for (const char of text.normalize('NFC')) {
    const code = char.codePointAt(0) ?? 0;
    if (code < SYLLABLE_BASE || code > SYLLABLE_LAST) {
      result += char;
      continue;
    }
    const offset = code - SYLLABLE_BASE;
    result +=
      (INITIALS[Math.floor(offset / 588)] ?? '') +
      (MEDIALS[Math.floor((offset % 588) / 28)] ?? '') +
      (FINALS[offset % 28] ?? '');
  }
  return result;
}
