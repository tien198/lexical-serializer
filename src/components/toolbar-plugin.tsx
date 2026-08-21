import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $isLinkNode,
  TOGGLE_LINK_COMMAND,
} from "@lexical/link";
import {
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type TextFormatType,
} from "lexical";
import { useCallback, useEffect, useState } from "react";

import { normalizeLinkUrl } from "../lib/link";

type SupportedTextFormat = Extract<TextFormatType, "bold" | "italic">;

const TEXT_FORMATS = [
  { format: "bold", label: "Bold", shortcut: "B" },
  { format: "italic", label: "Italic", shortcut: "I" },
] as const satisfies ReadonlyArray<{
  format: SupportedTextFormat;
  label: string;
  shortcut: string;
}>;

const INITIAL_FORMATS: Record<SupportedTextFormat, boolean> = {
  bold: false,
  italic: false,
};

export function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [activeFormats, setActiveFormats] = useState(INITIAL_FORMATS);
  const [activeLinkUrl, setActiveLinkUrl] = useState<string | null>(null);
  const [canAddLink, setCanAddLink] = useState(false);

  const updateToolbar = useCallback(() => {
    const selection = $getSelection();

    if (!$isRangeSelection(selection)) {
      setActiveLinkUrl(null);
      setCanAddLink(false);
      return;
    }

    const anchorNode = selection.anchor.getNode();
    const anchorParent = anchorNode.getParent();
    const linkNode = $isLinkNode(anchorNode)
      ? anchorNode
      : $isLinkNode(anchorParent)
        ? anchorParent
        : null;

    const nextFormats = {
      bold: selection.hasFormat("bold"),
      italic: selection.hasFormat("italic"),
    };

    setActiveFormats((currentFormats) => {
      if (
        currentFormats.bold === nextFormats.bold &&
        currentFormats.italic === nextFormats.italic
      ) {
        return currentFormats;
      }

      return nextFormats;
    });
    setActiveLinkUrl(linkNode?.getURL() ?? null);
    setCanAddLink(!selection.isCollapsed());
  }, []);

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(updateToolbar);
    });
  }, [editor, updateToolbar]);

  const applyFormat = (format: SupportedTextFormat) => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
  };

  const toggleLink = () => {
    if (activeLinkUrl !== null) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
      return;
    }

    const inputUrl = window.prompt("Enter the link URL", "https://");

    if (inputUrl === null) {
      return;
    }

    const normalizedUrl = normalizeLinkUrl(inputUrl);

    if (normalizedUrl === null) {
      window.alert("Enter a valid HTTP, HTTPS, email, phone, or relative URL.");
      return;
    }

    editor.dispatchCommand(TOGGLE_LINK_COMMAND, normalizedUrl);
  };

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Rich text formatting">
      {TEXT_FORMATS.map(({ format, label, shortcut }) => (
        <button
          aria-keyshortcuts={`Control+${shortcut} Meta+${shortcut}`}
          aria-label={label}
          aria-pressed={activeFormats[format]}
          className="format-button"
          data-format={format}
          key={format}
          onClick={() => applyFormat(format)}
          onMouseDown={(event) => event.preventDefault()}
          title={`${label} (Ctrl/Cmd+${shortcut})`}
          type="button"
        >
          <span aria-hidden="true" className="format-button-icon">
            {shortcut}
          </span>
          <span>{label}</span>
        </button>
      ))}
      <button
        aria-label={activeLinkUrl === null ? "Add link" : "Remove link"}
        aria-pressed={activeLinkUrl !== null}
        className="format-button"
        data-format="link"
        disabled={activeLinkUrl === null && !canAddLink}
        onClick={toggleLink}
        onMouseDown={(event) => event.preventDefault()}
        title={activeLinkUrl === null ? "Add link" : "Remove link"}
        type="button"
      >
        <span aria-hidden="true" className="format-button-icon">
          ↗
        </span>
        <span>Link</span>
      </button>
    </div>
  );
}
