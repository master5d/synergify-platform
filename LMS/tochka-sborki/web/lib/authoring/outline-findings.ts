import ts from 'typescript'
import type { Finding } from './finding'

/** Resolve fields in the original JSON. Missing fields use the enclosing object. */
export function outlineFindings(file: string, source: string) {
  const findings: Finding[] = []
  let document: ts.JsonSourceFile | undefined

  function add(path: (string | number)[], rule: string, msg: string) {
    document ??= ts.parseJsonText(file, source)
    const [statement] = document.statements
    let node: ts.Node | undefined = statement && ts.isExpressionStatement(statement) ? statement.expression : undefined
    let position = node?.getStart(document) ?? 0
    for (const key of path) {
      if (!node) break
      if (typeof key === 'number' && ts.isArrayLiteralExpression(node)) {
        if (!node.elements[key]) break
        node = node.elements[key]
        position = node.getStart(document)
      } else if (typeof key === 'string' && ts.isObjectLiteralExpression(node)) {
        const field = node.properties.filter(p =>
          ts.isPropertyAssignment(p) && ts.isStringLiteral(p.name) && p.name.text === key).at(-1)
        if (!field || !ts.isPropertyAssignment(field)) break
        node = field.initializer
        position = field.getStart(document)
      } else {
        break
      }
    }
    const line = document.getLineAndCharacterOfPosition(position).line + 1
    findings.push({ level: 'error', file, line, rule, msg })
  }

  return { findings, add }
}
