// [변경: 2026-12-14 12:59, 김병현 수정] 카카오톡 오픈채팅 게시판에서 복사한 자기소개 댓글을 자기소개 입력값으로 바꾸는 파서 최초 작성
// 복사한 텍스트는 댓글마다 '작성자 줄 → 날짜 줄 → 본문' 순서다. 날짜 줄을 기준으로 댓글을 자른다.
import type { IntroInput, Weekday } from './types/intro.js';
import type { KakaoComment, KakaoIntroResult, KakaoParseResult } from './types/kakao.js';
import { WEEKDAYS, validateIntroInput } from './validation.js';

/** 댓글 날짜 줄. 예: '12월 1일 오후 3:49', '2025년 12월 1일 오전 9:05' */
const DATE_LINE = /^(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일\s*(오전|오후)\s*(\d{1,2}):(\d{2})$/;

/** 양식 한 줄. '항목 : 값' (전각 콜론 포함) */
const FIELD_LINE = /^([^:：]{1,30}?)\s*[:：]\s*(.*)$/;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 카카오톡에서 방을 나간 멤버의 작성자 표시 */
const UNKNOWN_AUTHOR = '(알 수 없음)';

/** 양식 항목을 이만큼도 못 찾으면 자기소개가 아닌 댓글로 본다 */
const MIN_MATCHED_FIELDS = 3;

/** 비어 있을 때 '-' 로 채우는 글자 항목 */
const TEXT_KEYS = [
  'job',
  'workLocation',
  'drinkSmoke',
  'idealType',
  'hobby',
  'favoriteFood',
  'dislikedFood',
  'message',
] as const satisfies readonly (keyof IntroInput)[];

/** 화면 라벨(확인 메시지용) */
const KEY_LABELS: Record<keyof IntroInput, string> = {
  nickname: '닉네임',
  job: '하고있는일',
  workLocation: '직장위치',
  mbti: 'MBTI',
  relationship: '애인 유무',
  drinkSmoke: '주량/흡연',
  idealType: '이상형',
  hobby: '취미',
  favoriteFood: '좋아하는 음식',
  dislikedFood: '싫어하는 음식',
  availableDays: '모임참석 가능한 요일',
  message: '하고 싶은 한마디',
};

/** 양식 항목 이름(공백·기호 뺀 소문자) → 입력값 키 */
const LABEL_TO_KEY: Record<string, keyof IntroInput> = {
  하고있는일: 'job',
  하는일: 'job',
  직업: 'job',
  직장위치: 'workLocation',
  직장: 'workLocation',
  mbti: 'mbti',
  애인유무: 'relationship',
  애인: 'relationship',
  '주량/흡연': 'drinkSmoke',
  주량흡연: 'drinkSmoke',
  이상형: 'idealType',
  취미: 'hobby',
  좋아하는음식: 'favoriteFood',
  싫어하는음식: 'dislikedFood',
  모임참석가능한요일: 'availableDays',
  모임참석가능요일: 'availableDays',
  참석가능한요일: 'availableDays',
  참석가능요일: 'availableDays',
  하고싶은한마디: 'message',
  한마디: 'message',
};

/* ---------- 댓글 자르기 ---------- */

/** 날짜 줄을 KST 로 읽어 ISO(UTC) 로 바꾼다. 날짜 줄이 아니면 null */
function parseDateLine(line: string, now: Date): string | null {
  const m = DATE_LINE.exec(line);
  if (!m) return null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour12 = Number(m[5]);
  const minute = Number(m[6]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour12 < 1 || hour12 > 12 || minute > 59) return null;

  // 카카오톡은 올해 글에 연도를 빼고 보여 준다. 연도가 없는데 이번 달보다 뒤면 작년 글이다
  const nowKst = new Date(now.getTime() + KST_OFFSET_MS);
  let year = m[1] ? Number(m[1]) : nowKst.getUTCFullYear();
  if (!m[1] && month > nowKst.getUTCMonth() + 1) year -= 1;

  const hour = (hour12 % 12) + (m[4] === '오후' ? 12 : 0);
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - KST_OFFSET_MS).toISOString();
}

/** 앞뒤 빈 줄을 뺀다 */
function trimBlankLines(lines: string[]): string[] {
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start]?.trim()) start++;
  while (end > start && !lines[end - 1]?.trim()) end--;
  return lines.slice(start, end);
}

/** 붙여 넣은 게시판 텍스트를 댓글 단위로 자른다. 첫 댓글 앞(게시글 제목 등)은 버린다 */
export function splitComments(text: string, now: Date = new Date()): KakaoComment[] {
  const lines = text.normalize('NFC').split(/\r\n?|\n/).map((line) => line.trim());
  const starts: { index: number; createdAt: string }[] = [];
  lines.forEach((line, index) => {
    // 바로 윗줄(작성자)이 있어야 댓글 시작으로 본다
    if (index === 0 || !lines[index - 1]) return;
    const createdAt = parseDateLine(line, now);
    if (createdAt) starts.push({ index, createdAt });
  });

  return starts.map(({ index, createdAt }, i) => {
    const next = starts[i + 1];
    // 다음 댓글의 작성자 줄(날짜 줄 바로 위) 앞까지가 본문
    const bodyEnd = next ? next.index - 1 : lines.length;
    return {
      author: lines[index - 1] ?? '',
      dateText: lines[index] ?? '',
      createdAt,
      body: trimBlankLines(lines.slice(index + 1, bodyEnd)),
    };
  });
}

/* ---------- 항목 읽기 ---------- */

function normalizeLabel(label: string): string {
  return label.toLowerCase().replace(/[^0-9a-z가-힣/]/g, '');
}

/** 본문에서 '항목 : 값' 을 읽는다. 항목 줄이 아닌 줄은 바로 앞 항목 값에 이어 붙인다 */
function readFields(body: string[], notes: string[]): { fields: Partial<Record<keyof IntroInput, string>>; matched: number } {
  const fields: Partial<Record<keyof IntroInput, string>> = {};
  let current: keyof IntroInput | null = null;
  let matched = 0;
  const outside: string[] = [];

  for (const line of body) {
    if (!line) continue;
    const m = FIELD_LINE.exec(line);
    const key = m ? LABEL_TO_KEY[normalizeLabel(m[1] ?? '')] : undefined;
    if (m && key) {
      matched++;
      current = key;
      const value = (m[2] ?? '').trim();
      fields[key] = fields[key] ? `${fields[key]} ${value}`.trim() : value;
      continue;
    }
    if (current) {
      const glue = current === 'message' ? '\n' : ' ';
      fields[current] = fields[current] ? `${fields[current]}${glue}${line}` : line;
    } else {
      outside.push(line);
    }
  }
  if (outside.length > 0) notes.push(`양식 앞의 글은 넣지 않음: "${outside.join(' / ')}"`);
  return { fields, matched };
}

/** 'ISTP(J)', 'esfj' → 'ISTP', 'ESFJ'. 못 찾으면 '모름' */
function toMbti(raw: string | undefined, notes: string[]): string {
  const text = (raw ?? '').trim();
  const found = text.toUpperCase().match(/[EI][SN][TF][JP]/)?.[0];
  if (found) {
    if (found !== text.toUpperCase()) notes.push(`MBTI: "${text}" → ${found}`);
    return found;
  }
  if (text !== '모름') notes.push(`MBTI: "${text}" → 모름`);
  return '모름';
}

/** '무', 'x', '솔로입니다', 'O' 등을 '유' / '무' 로. 못 읽으면 null */
function toRelationship(raw: string | undefined, notes: string[]): '유' | '무' | null {
  const text = (raw ?? '').trim();
  // '있었는데 없어요' 처럼 섞이면 없다는 쪽을 먼저 본다
  const single = /무|없|솔로|싱글|모솔|^(?:[x×✕❌]|no?\b|ㄴ)/i;
  const taken = /유|있|커플|연애\s*중|^(?:[o0⭕]|y(?:es)?\b|ㅇ)/i;
  const value = single.test(text) ? '무' : taken.test(text) ? '유' : null;
  if (value && value !== text) notes.push(`애인 유무: "${text}" → ${value}`);
  return value;
}

/** '평일', '주말', '금, 토', '월~금', '전부 가능' 같은 글을 요일 목록으로 */
function toDays(raw: string | undefined, notes: string[]): Weekday[] {
  const text = (raw ?? '').replace(/\s+/g, ' ').trim();
  const days = new Set<Weekday>();
  const addRange = (from: number, to: number) => {
    // '금~월' 처럼 주를 넘어가는 범위도 받는다
    for (let i = from; ; i = (i + 1) % 7) {
      const day = WEEKDAYS[i];
      if (day) days.add(day);
      if (i === to) break;
    }
  };

  if (/평일/.test(text)) addRange(0, 4);
  // '쥬말' 같은 오타도 받는다
  if (/[주쥬]말/.test(text)) addRange(5, 6);

  const rest = text.replace(/평일|[주쥬]말|매일/g, ' ').replace(/요일|욜/g, '');
  for (const m of rest.matchAll(/([월화수목금토일])\s*[~\-–]\s*([월화수목금토일])/g)) {
    addRange(WEEKDAYS.indexOf(m[1] as Weekday), WEEKDAYS.indexOf(m[2] as Weekday));
  }
  // 다른 한글 사이에 낀 글자('대화'의 '화' 등)는 요일로 보지 않는다
  for (const m of rest.matchAll(/(?<![가-힣])([월화수목금토일]+)(?![가-힣])/g)) {
    for (const ch of m[1] ?? '') days.add(ch as Weekday);
  }

  // '전부', '다 가능' 은 특정 요일을 하나도 못 찾았을 때만 전체로 본다('주말 다 가능' 은 주말만)
  if (days.size === 0 && /전부|모두|매일|상관\s*없|언제|아무\s*때|다\s*(?:가능|돼|되|좋)|올타임/.test(text)) {
    addRange(0, 6);
  }

  const result = WEEKDAYS.filter((day) => days.has(day));
  notes.push(`요일: "${text}" → ${result.join('') || '(못 읽음)'}`);
  return result;
}

/* ---------- 댓글 → 자기소개 ---------- */

function toIntro(comment: KakaoComment, fields: Partial<Record<keyof IntroInput, string>>, notes: string[]): KakaoIntroResult {
  const errors: string[] = [];

  const raw: Record<string, unknown> = { nickname: comment.author };
  for (const key of TEXT_KEYS) {
    const value = fields[key]?.trim();
    if (!value) notes.push(`${KEY_LABELS[key]}: 비어 있어서 '-' 로 채움`);
    raw[key] = value || '-';
  }
  raw.mbti = toMbti(fields.mbti, notes);

  const relationship = toRelationship(fields.relationship, notes);
  if (!relationship) errors.push(`애인 유무를 읽지 못함: "${fields.relationship ?? ''}" (원문을 '유' 또는 '무' 로 고쳐 주세요)`);
  raw.relationship = relationship;

  raw.availableDays = toDays(fields.availableDays, notes);

  const result = validateIntroInput(raw);
  if (!result.ok) {
    // 애인 유무는 위에서 더 자세한 문구로 이미 알렸다
    errors.push(...result.errors.filter((e) => !(relationship === null && e.startsWith('애인 유무'))));
    return { comment, entry: null, notes, errors };
  }
  if (errors.length > 0) return { comment, entry: null, notes, errors };
  return { comment, entry: { input: result.value, createdAt: comment.createdAt }, notes, errors };
}

/** 붙여 넣은 게시판 텍스트 전체를 읽는다 */
export function parseKakaoBoard(text: string, now: Date = new Date()): KakaoParseResult {
  const result: KakaoParseResult = { intros: [], skipped: [] };
  for (const comment of splitComments(text, now)) {
    const joined = comment.body.join('\n');
    if (joined.includes('삭제된 댓글')) {
      result.skipped.push({ comment, reason: '삭제된 댓글' });
      continue;
    }
    if (comment.author === UNKNOWN_AUTHOR) {
      result.skipped.push({ comment, reason: '작성자 알 수 없음(방을 나간 멤버)' });
      continue;
    }
    const notes: string[] = [];
    const { fields, matched } = readFields(comment.body, notes);
    if (matched < MIN_MATCHED_FIELDS) {
      result.skipped.push({ comment, reason: '자기소개 양식이 아님' });
      continue;
    }
    result.intros.push(toIntro(comment, fields, notes));
  }
  return result;
}
