import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";

import { AstDialogPlugin } from "./ast-dialog-plugin";
import { ToolbarPlugin } from "./toolbar-plugin";

const editorConfig = {
  namespace: "BoldItalicEditor",
  theme: {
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
    <section className="editor-card" aria-label="Rich text editor">
      <LexicalComposer initialConfig={editorConfig}>
        <ToolbarPlugin />
        <div className="editor-surface">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                aria-label="Rich text content"
                className="editor-input"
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
        <HistoryPlugin />
        <AutoFocusPlugin />

        <footer className="editor-footer">
          <span>Rich text</span>
          <span aria-hidden="true" className="status-dot" />
          <span>Bold &amp; italic</span>
          <AstDialogPlugin />
        </footer>
      </LexicalComposer>
    </section>
  );
}
