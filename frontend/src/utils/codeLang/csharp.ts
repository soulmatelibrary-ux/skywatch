// C# 색칠 규칙 (작업 028)
import { kw, type CodeRule } from './words';

export const CSHARP_RULES: CodeRule[] = [
  ['com', /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
  ['str', /\$?@"(?:[^"]|"")*"?|\$?"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])'?/y],
  ['kw', kw('abstract as async await base bool break byte case catch char class const continue decimal default delegate do double else enum event explicit false finally fixed float for foreach get if implicit in int interface internal is lock long namespace new null object out override params private protected public readonly ref return sealed set short static string struct switch this throw true try typeof uint ulong using var virtual void while yield')],
  ['fn', /[A-Za-z_]\w*(?=\s*[(<])|\b[A-Z]\w*/y],
  ['num', /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?[fFdDmMlL]?\b/y],
  ['op', /[=<>!+\-*/%|&?:^~]+/y],
];
