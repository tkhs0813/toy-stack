import type { Plugin, TransformResult } from "vite";
import { parse } from "@babel/parser";
import * as t from "@babel/types";

export function toyStackJsx(): Plugin {
  return {
    name: "vite-plugin-toy-stack-jsx",
    enforce: "pre", // TypeScriptの変換より先に走らせる
    transform(code: string, id: string): TransformResult | null {
      if (!id.endsWith(".tsx") && !id.endsWith(".jsx")) return null;

      const ast = parse(code, {
        sourceType: "module",
        plugins: ["jsx", "typescript"],
      });

      return {
        code: transformJSX(ast.program.body, code),
        map: null, // source mapは今回省略
      };
    },
  };
}

// -----------------------------------------------
// JSX → h() 変換
// -----------------------------------------------

function transformJSX(body: t.Statement[], code: string): string {
  const replacements: Array<{
    start: number;
    end: number;
    replacement: string;
  }> = [];

  function walk(node: t.Node): void {
    if (t.isJSXElement(node)) {
      replacements.push({
        start: node.start!,
        end: node.end!,
        replacement: transformJSXElement(node, code),
      });
      return; // 子は transformJSXElement 内で再帰処理
    }
    for (const key of Object.keys(node)) {
      const child = (node as unknown as Record<string, unknown>)[key];
      if (child && typeof child === "object") {
        if (Array.isArray(child)) {
          child.forEach(
            (c) =>
              c && typeof c === "object" && "type" in c && walk(c as t.Node),
          );
        } else if ("type" in child) {
          walk(child as t.Node);
        }
      }
    }
  }

  body.forEach(walk);

  // 後ろから置換することでインデックスがずれない
  let result = code;
  for (const { start, end, replacement } of replacements.sort(
    (a, b) => b.start - a.start,
  )) {
    result = result.slice(0, start) + replacement + result.slice(end);
  }

  // h のimportを先頭に追加
  result = `import { h } from "@toy-stack/vdom";\n` + result;

  return result;
}

function transformJSXElement(node: t.JSXElement, code: string): string {
  const nameNode = node.openingElement.name;
  const tag = t.isJSXIdentifier(nameNode) ? nameNode.name : "div";

  // props
  const props = node.openingElement.attributes.flatMap((attr) => {
    if (!t.isJSXAttribute(attr)) return [];
    const key = t.isJSXIdentifier(attr.name)
      ? attr.name.name
      : String(attr.name);
    if (attr.value === null) return [`${key}: true`];
    if (t.isStringLiteral(attr.value)) return [`${key}: "${attr.value.value}"`];
    if (
      t.isJSXExpressionContainer(attr.value) &&
      !t.isJSXEmptyExpression(attr.value.expression)
    ) {
      return [
        `${key}: ${code.slice(attr.value.expression.start!, attr.value.expression.end!)}`,
      ];
    }
    return [];
  });

  const propsStr = props.length > 0 ? `{ ${props.join(", ")} }` : "null";

  // children
  const children = node.children.flatMap((child) => {
    if (t.isJSXText(child)) {
      const text = child.value.trim();
      return text ? [`"${text}"`] : [];
    }
    if (t.isJSXElement(child)) {
      return [transformJSXElement(child, code)];
    }
    if (
      t.isJSXExpressionContainer(child) &&
      !t.isJSXEmptyExpression(child.expression)
    ) {
      return [code.slice(child.expression.start!, child.expression.end!)];
    }
    return [];
  });

  const childrenStr = children.length > 0 ? ", " + children.join(", ") : "";
  return `h("${tag}", ${propsStr}${childrenStr})`;
}
