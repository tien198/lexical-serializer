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

type SerializedLink = SerializedNodeWithChildren & {
  rel?: null | string;
  target?: null | string;
  title?: null | string;
  url: string;
};

type Markup = {
  close: string;
  key: string;
  open: string;
};

const FORMAT_MARKUP = [
  {
    flag: IS_BOLD,
    markup: { close: "{/strong}", key: "strong", open: "{#strong}" },
  },
  {
    flag: IS_ITALIC,
    markup: { close: "{/em}", key: "em", open: "{#em}" },
  },
] as const;

type InlineToken = {
  markups: readonly Markup[];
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

function isSerializedLink(node: SerializedLexicalNode): node is SerializedLink {
  return (
    node.type === "link" &&
    hasChildren(node) &&
    "url" in node &&
    typeof (node as { url?: unknown }).url === "string"
  );
}

function escapeMessageText(text: string) {
  return text
    .replaceAll("\\", "\\\\")
    .replaceAll("{", "\\{")
    .replaceAll("}", "\\}");
}

function escapeMarkupLiteral(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("|", "\\|");
}

function createLinkMarkup(node: SerializedLink): Markup {
  const options = [
    ["href", node.url],
    ["target", node.target],
    ["rel", node.rel],
    ["title", node.title],
  ]
    .filter((option): option is [string, string] => typeof option[1] === "string")
    .map(([name, value]) => `${name}=|${escapeMarkupLiteral(value)}|`)
    .join(" ");
  const open = `{#link ${options}}`;

  return { close: "{/link}", key: open, open };
}

function collectInlineTokens(
  node: SerializedLexicalNode,
  tokens: InlineToken[],
  ancestorMarkups: readonly Markup[] = [],
) {
  if (isSerializedLink(node)) {
    const linkMarkup = createLinkMarkup(node);
    node.children.forEach((child) =>
      collectInlineTokens(child, tokens, [...ancestorMarkups, linkMarkup]),
    );
    return;
  }

  if (isSerializedText(node)) {
    tokens.push({
      markups: [
        ...ancestorMarkups,
        ...FORMAT_MARKUP.filter(
          ({ flag }) => (node.format & flag) !== 0,
        ).map(({ markup }) => markup),
      ],
      text: escapeMessageText(node.text),
    });
    return;
  }

  if (node.type === "linebreak") {
    tokens.push({ markups: ancestorMarkups, text: "{#br/}" });
    return;
  }

  if (node.type === "tab") {
    tokens.push({ markups: ancestorMarkups, text: "\t" });
    return;
  }

  if (hasChildren(node)) {
    node.children.forEach((child) =>
      collectInlineTokens(child, tokens, ancestorMarkups),
    );
  }
}

function convertNode(node: SerializedLexicalNode) {
  const tokens: InlineToken[] = [];
  const activeMarkups: Markup[] = [];
  let message = "";

  collectInlineTokens(node, tokens);

  for (const token of tokens) {
    let commonMarkupCount = 0;

    while (
      activeMarkups[commonMarkupCount]?.key ===
      token.markups[commonMarkupCount]?.key &&
      commonMarkupCount < activeMarkups.length
    ) {
      commonMarkupCount += 1;
    }

    for (
      let index = activeMarkups.length - 1;
      index >= commonMarkupCount;
      index -= 1
    ) {
      message += activeMarkups[index].close;
    }

    activeMarkups.length = commonMarkupCount;

    for (const markup of token.markups.slice(commonMarkupCount)) {
      message += markup.open;
      activeMarkups.push(markup);
    }

    message += token.text;
  }

  for (const markup of activeMarkups.toReversed()) {
    message += markup.close;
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
