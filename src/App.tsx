import { EditorIntro } from "./components/editor-intro";
import { KeyboardHint } from "./components/keyboard-hint";
import { RichTextEditor } from "./components/rich-text-editor";

import "./App.css";

function App() {
  return (
    <main className="app-shell">
      <EditorIntro />
      <RichTextEditor />
      <KeyboardHint />
    </main>
  );
}

export default App;
