import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { LinkNode } from "@lexical/link";

import { validateLinkUrl } from "../lib/link";
import { AstDialogPlugin } from "./ast-dialog-plugin";
import { ToolbarPlugin } from "./toolbar-plugin";

const editorConfig = {
  namespace: "BoldItalicEditor",
  nodes: [LinkNode],
  theme: {
    link: "editor-link",
    paragraph: "editor-paragraph",
    text: {
      bold: "editor-text-bold",
      italic: "editor-text-italic",
    },
  },
  onError(error: Error) {
    throw error;
  },
};

export function RichTextEditor() {
  return (
    <section
      className="editor-card"
      aria-describedby="rich-text-agent-instructions"
      aria-label="Rich text editor"
    >
      <p className="sr-only" id="rich-text-agent-instructions">
        Enter content in the editor, select text, and use the Bold, Italic, or
        Add link toolbar buttons. Use Generate Markup to produce and copy the
        Paraglide message.
      </p>
      <LexicalComposer initialConfig={editorConfig}>
        <ToolbarPlugin />
        <div className="editor-surface">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                aria-multiline="true"
                aria-label="Rich text content"
                className="editor-input"
                role="textbox"
              />
            }
            placeholder={
              <p className="editor-placeholder">
                Start writing something thoughtful…
              </p>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
        <LinkPlugin validateUrl={validateLinkUrl} />
        <HistoryPlugin />
        <AutoFocusPlugin />

        <footer className="editor-footer">
          <span>Rich text</span>
          <span aria-hidden="true" className="status-dot" />
          <span>Bold, italic &amp; links</span>
          <AstDialogPlugin />
        </footer>
      </LexicalComposer>
    </section>
  );
}
