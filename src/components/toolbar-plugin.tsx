import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $isLinkNode,
  $toggleLink,
  TOGGLE_LINK_COMMAND,
} from "@lexical/link";
import {
  $getSelection,
  $isRangeSelection,
  $setSelection,
  FORMAT_TEXT_COMMAND,
  type RangeSelection,
  type TextFormatType,
} from "lexical";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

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
  const [isLinkFormOpen, setIsLinkFormOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("https://");
  const [linkError, setLinkError] = useState("");
  const linkInputRef = useRef<HTMLInputElement>(null);
  const savedSelectionRef = useRef<RangeSelection>(null);
  const linkInputId = useId();
  const linkErrorId = useId();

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

  useEffect(() => {
    if (isLinkFormOpen) {
      linkInputRef.current?.focus();
    }
  }, [isLinkFormOpen]);

  const applyFormat = (format: SupportedTextFormat) => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
  };

  const handleLinkButton = () => {
    if (activeLinkUrl !== null) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
      setIsLinkFormOpen(false);
      return;
    }

    let selectedRange: RangeSelection | null = null;

    editor.getEditorState().read(() => {
      const selection = $getSelection();

      if ($isRangeSelection(selection) && !selection.isCollapsed()) {
        selectedRange = selection.clone();
      }
    });

    if (selectedRange === null) {
      return;
    }

    savedSelectionRef.current = selectedRange;
    setLinkInput("https://");
    setLinkError("");
    setIsLinkFormOpen(true);
  };

  const handleLinkSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedUrl = normalizeLinkUrl(linkInput);

    if (normalizedUrl === null) {
      setLinkError("Enter a valid HTTP, HTTPS, email, phone, or relative URL.");
      return;
    }

    const savedSelection = savedSelectionRef.current;

    if (savedSelection === null) {
      setLinkError("Select text in the editor before adding a link.");
      return;
    }

    editor.update(() => {
      $setSelection(savedSelection);
      $toggleLink(normalizedUrl);
    });
    savedSelectionRef.current = null;
    setIsLinkFormOpen(false);
    setLinkError("");
    editor.focus();
  };

  const cancelLink = () => {
    const savedSelection = savedSelectionRef.current;

    if (savedSelection !== null) {
      editor.update(() => $setSelection(savedSelection));
    }

    savedSelectionRef.current = null;
    setIsLinkFormOpen(false);
    setLinkError("");
    editor.focus();
  };

  return (
    <>
      <div
        className="editor-toolbar"
        role="toolbar"
        aria-label="Rich text formatting"
      >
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
          aria-controls={linkInputId}
          aria-expanded={isLinkFormOpen}
          aria-label={activeLinkUrl === null ? "Add link" : "Remove link"}
          aria-pressed={activeLinkUrl !== null}
          className="format-button"
          data-format="link"
          disabled={activeLinkUrl === null && !canAddLink && !isLinkFormOpen}
          onClick={handleLinkButton}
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

      {isLinkFormOpen ? (
        <form
          aria-label="Add link to selected text"
          className="link-form"
          onSubmit={handleLinkSubmit}
        >
          <label className="link-form-label" htmlFor={linkInputId}>
            Link URL
          </label>
          <input
            aria-describedby={linkError === "" ? undefined : linkErrorId}
            autoComplete="url"
            className="link-form-input"
            id={linkInputId}
            inputMode="url"
            onChange={(event) => {
              setLinkInput(event.target.value);
              setLinkError("");
            }}
            ref={linkInputRef}
            type="text"
            value={linkInput}
          />
          <button className="link-form-submit" type="submit">
            Apply link
          </button>
          <button
            className="link-form-cancel"
            onClick={cancelLink}
            type="button"
          >
            Cancel
          </button>
          {linkError === "" ? null : (
            <p className="link-form-error" id={linkErrorId} role="alert">
              {linkError}
            </p>
          )}
        </form>
      ) : null}
    </>
  );
}
