import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { Dialog } from "@base-ui/react/dialog";
import {
  type PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from "react";

import { convertLexicalAstToParaglideMessage } from "../lib/lexical-to-paraglide";

type DialogPosition = {
  x: number;
  y: number;
};

type DragSession = {
  maxX: number;
  maxY: number;
  minX: number;
  minY: number;
  originX: number;
  originY: number;
  pointerId: number;
  startX: number;
  startY: number;
};

const INITIAL_POSITION: DialogPosition = { x: 0, y: 0 };
const VIEWPORT_MARGIN = 16;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

type SnapshotDialogProps = {
  description: string;
  eyebrow: string;
  getContent: () => string;
  title: string;
  triggerLabel: string;
};

type CopyStatus = "idle" | "copied" | "error";

function SnapshotDialog({
  description,
  eyebrow,
  getContent,
  title,
  triggerLabel,
}: SnapshotDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [content, setContent] = useState("");
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const popupRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef<DialogPosition>(INITIAL_POSITION);
  const dragSessionRef = useRef<DragSession>(null);

  const moveDialog = (x: number, y: number) => {
    positionRef.current = { x, y };
    popupRef.current?.style.setProperty("--ast-dialog-x", `${x}px`);
    popupRef.current?.style.setProperty("--ast-dialog-y", `${y}px`);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      dragSessionRef.current = null;
    }

    setIsOpen(open);
  };

  const handleGenerate = () => {
    setContent(getContent());
    setCopyStatus("idle");

    if (!isOpen) {
      moveDialog(INITIAL_POSITION.x, INITIAL_POSITION.y);
      setIsOpen(true);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  };

  const handleDragStart = (event: ReactPointerEvent<HTMLElement>) => {
    const popup = popupRef.current;
    const target = event.target as Element;

    if (
      popup === null ||
      event.button !== 0 ||
      !event.isPrimary ||
      target.closest("button") !== null
    ) {
      return;
    }

    const position = positionRef.current;
    const bounds = popup.getBoundingClientRect();
    const baseLeft = bounds.left - position.x;
    const baseTop = bounds.top - position.y;

    dragSessionRef.current = {
      maxX: window.innerWidth - VIEWPORT_MARGIN - baseLeft - bounds.width,
      maxY: window.innerHeight - VIEWPORT_MARGIN - baseTop - bounds.height,
      minX: VIEWPORT_MARGIN - baseLeft,
      minY: VIEWPORT_MARGIN - baseTop,
      originX: event.clientX,
      originY: event.clientY,
      pointerId: event.pointerId,
      startX: position.x,
      startY: position.y,
    };

    popup.dataset.dragging = "true";
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLElement>) => {
    const dragSession = dragSessionRef.current;

    if (dragSession === null || dragSession.pointerId !== event.pointerId) {
      return;
    }

    const nextX = clamp(
      dragSession.startX + event.clientX - dragSession.originX,
      dragSession.minX,
      dragSession.maxX,
    );
    const nextY = clamp(
      dragSession.startY + event.clientY - dragSession.originY,
      dragSession.minY,
      dragSession.maxY,
    );

    moveDialog(nextX, nextY);
  };

  const handleDragEnd = (event: ReactPointerEvent<HTMLElement>) => {
    const dragSession = dragSessionRef.current;

    if (dragSession === null || dragSession.pointerId !== event.pointerId) {
      return;
    }

    dragSessionRef.current = null;
    popupRef.current?.removeAttribute("data-dragging");

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <Dialog.Root
      disablePointerDismissal
      modal={false}
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="ast-dialog-trigger"
        onClick={handleGenerate}
        type="button"
      >
        {triggerLabel}
      </button>

      <Dialog.Portal>
        <Dialog.Viewport className="ast-dialog-viewport">
          <Dialog.Popup className="ast-dialog-popup" ref={popupRef}>
            <header
              className="ast-dialog-header"
              onPointerCancel={handleDragEnd}
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              title="Drag to move the dialog"
            >
              <div>
                <p className="ast-dialog-eyebrow">
                  {eyebrow} · drag to move
                </p>
                <Dialog.Title className="ast-dialog-title">{title}</Dialog.Title>
                <Dialog.Description className="ast-dialog-description">
                  {description}
                </Dialog.Description>
              </div>
              <Dialog.Close
                className="ast-dialog-icon-close"
                aria-label="Close"
              >
                <span aria-hidden="true">×</span>
              </Dialog.Close>
            </header>

            <pre
              aria-label={`${title} generated content`}
              aria-live="polite"
              className="ast-dialog-code"
              role="region"
              tabIndex={0}
            >
              <code className="break-all whitespace-pre-wrap">{content}</code>
            </pre>

            <footer className="ast-dialog-actions">
              <span className="ast-dialog-copy-status" role="status">
                {copyStatus === "copied"
                  ? "Copied to clipboard"
                  : copyStatus === "error"
                    ? "Could not access clipboard"
                    : ""}
              </span>
              <button
                aria-label={`Copy ${title}`}
                className="ast-dialog-copy"
                onClick={handleCopy}
                type="button"
              >
                {copyStatus === "copied" ? "Copied" : "Copy"}
              </button>
              <Dialog.Close className="ast-dialog-close">Close</Dialog.Close>
            </footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AstDialogPlugin() {
  const [editor] = useLexicalComposerContext();

  const getSerializedAst = () =>
    JSON.stringify(editor.getEditorState().toJSON(), null, 2);
  const getParaglideMessage = () =>
    convertLexicalAstToParaglideMessage(editor.getEditorState().toJSON());

  return (
    <div className="ast-dialog-triggers">
      <SnapshotDialog
        description="Generated from the editor content when this dialog opened."
        eyebrow="Editor state snapshot"
        getContent={getSerializedAst}
        title="Lexical AST"
        triggerLabel="Generate AST"
      />
      <SnapshotDialog
        description="Paraglide message syntax generated from the current Lexical AST."
        eyebrow="Rich-text message"
        getContent={getParaglideMessage}
        title="Paraglide Markup"
        triggerLabel="Generate Markup"
      />
    </div>
  );
}
