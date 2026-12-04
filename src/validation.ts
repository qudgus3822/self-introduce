// [변경: 2026-12-04 17:13, 김병현 수정] 자기소개 입력 검증 최초 작성
import type { ValidationResult } from './types/common.js';
import type { IntroInput, RelationshipStatus, Weekday } from './types/intro.js';

export const WEEKDAYS: readonly Weekday[] = ['월', '화', '수', '목', '금', '토', '일'];

export const MBTI_TYPES: readonly string[] = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
  '모름',
];

const RELATIONSHIP: readonly RelationshipStatus[] = ['유', '무'];

/** 한 줄 텍스트 필드 (키, 화면 라벨, 최대 길이) */
const TEXT_FIELDS: ReadonlyArray<{ key: keyof IntroInput; label: string; max: number }> = [
  { key: 'nickname', label: '닉네임', max: 20 },
  { key: 'job', label: '하고있는일', max: 50 },
  { key: 'workLocation', label: '직장위치', max: 50 },
  { key: 'drinkSmoke', label: '주량/흡연', max: 50 },
  { key: 'idealType', label: '이상형', max: 100 },
  { key: 'hobby', label: '취미', max: 100 },
  { key: 'favoriteFood', label: '좋아하는 음식', max: 50 },
  { key: 'dislikedFood', label: '싫어하는 음식', max: 50 },
];

const MESSAGE_MAX = 300;

function asText(value: unknown): string {
  return typeof value === 'string' ? value.normalize('NFC').trim() : '';
}

/** 줄바꿈·연속 공백을 한 칸으로 합친 한 줄 텍스트 */
function asSingleLine(value: unknown): string {
  return asText(value).replace(/\s+/g, ' ');
}

export function validateIntroInput(body: unknown): ValidationResult<IntroInput> {
  const src = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const errors: string[] = [];
  const text: Partial<Record<keyof IntroInput, string>> = {};

  for (const { key, label, max } of TEXT_FIELDS) {
    const value = asSingleLine(src[key]);
    if (!value) errors.push(`${label}을(를) 입력해 주세요.`);
    else if (value.length > max) errors.push(`${label}은(는) ${max}자 이하로 입력해 주세요.`);
    text[key] = value;
  }

  const mbti = asSingleLine(src.mbti).toUpperCase();
  if (!MBTI_TYPES.includes(mbti)) errors.push('MBTI를 선택해 주세요.');

  const relationship = asSingleLine(src.relationship) as RelationshipStatus;
  if (!RELATIONSHIP.includes(relationship)) errors.push('애인 유무를 선택해 주세요.');

  const rawDays = Array.isArray(src.availableDays) ? src.availableDays : [];
  // 요일 순서대로 정렬하고 중복을 없앤다
  const availableDays = WEEKDAYS.filter((day) => rawDays.includes(day));
  if (availableDays.length === 0) errors.push('모임참석 가능한 요일을 하나 이상 선택해 주세요.');

  const message = asText(src.message).replace(/\r\n?/g, '\n');
  if (!message) errors.push('하고 싶은 한마디를 입력해 주세요.');
  else if (message.length > MESSAGE_MAX) errors.push(`하고 싶은 한마디는 ${MESSAGE_MAX}자 이하로 입력해 주세요.`);

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      nickname: text.nickname ?? '',
      job: text.job ?? '',
      workLocation: text.workLocation ?? '',
      mbti,
      relationship,
      drinkSmoke: text.drinkSmoke ?? '',
      idealType: text.idealType ?? '',
      hobby: text.hobby ?? '',
      favoriteFood: text.favoriteFood ?? '',
      dislikedFood: text.dislikedFood ?? '',
      availableDays,
      message,
    },
  };
}
