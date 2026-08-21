import {
  IS_BOLD,
  IS_ITALIC,
  type SerializedEditorState,
  type SerializedLexicalNode,
} from "lexical";

type SerializedNodeWithChildren = SerializedLexicalNode & {
  children: SerializedLexicalNode[];
};

type SerializedText = SerializedLexicalNode & {
  format: number;
  text: string;
};

const FORMAT_MARKUP = [
  { flag: IS_BOLD, tag: "strong" },
  { flag: IS_ITALIC, tag: "em" },
] as const;

type MarkupTag = (typeof FORMAT_MARKUP)[number]["tag"];

type InlineToken = {
  markupTags: readonly MarkupTag[] | null;
  text: string;
};

function hasChildren(
  node: SerializedLexicalNode,
): node is SerializedNodeWithChildren {
  return (
    "children" in node &&
    Array.isArray((node as { children?: unknown }).children)
  );
}

function isSerializedText(node: SerializedLexicalNode): node is SerializedText {
  return (
    node.type === "text" &&
    "text" in node &&
    typeof (node as { text?: unknown }).text === "string" &&
    "format" in node &&
    typeof (node as { format?: unknown }).format === "number"
  );
}

function escapeMessageText(text: string) {
  return text
    .replaceAll("\\", "\\\\")
    .replaceAll("{", "\\{")
    .replaceAll("}", "\\}");
}

function collectInlineTokens(
  node: SerializedLexicalNode,
  tokens: InlineToken[],
) {
  if (isSerializedText(node)) {
    tokens.push({
      markupTags: FORMAT_MARKUP.filter(
        ({ flag }) => (node.format & flag) !== 0,
      ).map(({ tag }) => tag),
      text: escapeMessageText(node.text),
    });
    return;
  }

  if (node.type === "linebreak") {
    tokens.push({ markupTags: null, text: "{#br/}" });
    return;
  }

  if (node.type === "tab") {
    tokens.push({ markupTags: null, text: "\t" });
    return;
  }

  if (hasChildren(node)) {
    node.children.forEach((child) => collectInlineTokens(child, tokens));
  }
}

function convertNode(node: SerializedLexicalNode) {
  const tokens: InlineToken[] = [];
  const activeTags: MarkupTag[] = [];
  let message = "";

  collectInlineTokens(node, tokens);

  for (const token of tokens) {
    if (token.markupTags !== null) {
      let commonTagCount = 0;

      while (
        activeTags[commonTagCount] === token.markupTags[commonTagCount] &&
        commonTagCount < activeTags.length
      ) {
        commonTagCount += 1;
      }

      for (
        let index = activeTags.length - 1;
        index >= commonTagCount;
        index -= 1
      ) {
        message += `{/${activeTags[index]}}`;
      }

      activeTags.length = commonTagCount;

      for (const tag of token.markupTags.slice(commonTagCount)) {
        message += `{#${tag}}`;
        activeTags.push(tag);
      }
    }

    message += token.text;
  }

  for (const tag of activeTags.toReversed()) {
    message += `{/${tag}}`;
  }

  return message;
}

/**
 * Converts a serialized Lexical editor state into an Inlang/Paraglide message
 * pattern using markup placeholders for the editor's supported rich text.
 */
export function convertLexicalAstToParaglideMessage(
  editorState: SerializedEditorState,
) {
  return editorState.root.children.map(convertNode).join("{#br/}");
}
