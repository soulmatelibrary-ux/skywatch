// Python 색칠 규칙 (작업 028) — @장식은 함수 색
import { kw, type CodeRule } from './words';

export const PYTHON_RULES: CodeRule[] = [
  ['com', /#[^\n]*/y],
  ['str', /[rbfRBF]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)/y],
  ['fn', /@[A-Za-z_][\w.]*/y],
  ['kw', kw('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self')],
  ['fn', /[A-Za-z_]\w*(?=\s*\()/y],
  ['num', /\b\d+(?:\.\d+)?\b/y],
  ['op', /[=<>!+\-*/%|&^~]+|->/y],
];
