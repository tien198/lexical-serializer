import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type TextFormatType,
} from "lexical";
import { useCallback, useEffect, useState } from "react";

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

  const updateToolbar = useCallback(() => {
    const selection = $getSelection();

    if (!$isRangeSelection(selection)) {
      return;
    }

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
  }, []);

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(updateToolbar);
    });
  }, [editor, updateToolbar]);

  const applyFormat = (format: SupportedTextFormat) => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
  };

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Text formatting">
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
    </div>
  );
}
