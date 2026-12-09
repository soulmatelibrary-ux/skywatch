// 로그 색칠 규칙 (작업 028) — 시각은 흐리게, ERROR·WARN 등 수준어 강조
import type { CodeRule } from './words';

export const LOG_RULES: CodeRule[] = [
  ['time', /\d{4}[-/.]\d{2}[-/.]\d{2}[ T]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?|\b\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\b/y],
  ['err', /\b(?:ERROR|ERR|FATAL|CRITICAL|FAIL(?:ED|URE)?)\b/y],
  ['warn', /\b(?:WARN|WARNING)\b/y],
  ['info', /\b(?:INFO|NOTICE)\b/y],
  ['dbg', /\b(?:DEBUG|TRACE|VERBOSE)\b/y],
  ['str', /"[^"\n]*"/y],
];
