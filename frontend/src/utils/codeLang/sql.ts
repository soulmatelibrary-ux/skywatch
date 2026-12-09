// SQL 색칠 규칙 (작업 028)
import { kwi, type CodeRule } from './words';

export const SQL_RULES: CodeRule[] = [
  ['com', /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y],
  ['str', /'(?:[^']|'')*'?/y],
  ['kw', kwi('select from where and or not in is null as on join left right inner outer full cross group by order having limit offset insert into values update set delete create alter drop table view index primary key foreign references distinct union all case when then else end exists between like ilike asc desc with returning begin commit rollback truncate top count sum avg min max coalesce cast')],
  ['fn', /[A-Za-z_]\w*(?=\s*\()/y],
  ['num', /\b\d+(?:\.\d+)?\b/y],
  ['op', /[=<>!+\-*/%|&]+/y],
];
