import { html } from "@codemirror/lang-html";
import { syntaxTree } from "@codemirror/language";
import { linter, lintGutter, type Diagnostic } from "@codemirror/lint";
import { redo, undo } from "@codemirror/commands";
import { openSearchPanel } from "@codemirror/search";
import { basicSetup, EditorView } from "codemirror";
import { useEffect, useRef } from "react";

/** Underlines places where the HTML does not parse. */
const htmlErrors = linter((view) => {
  const problems: Diagnostic[] = [];
  syntaxTree(view.state).iterate({
    enter: (node) => {
      if (node.type.isError || node.name === "MismatchedCloseTag") {
        problems.push({
          from: node.from,
          to: Math.max(node.to, Math.min(node.from + 1, view.state.doc.length)),
          severity: "error",
          message: "HTML syntax error (check this tag)",
        });
      }
    },
  });
  return problems.slice(0, 50);
});

async function format(source: string) {
  const [prettier, htmlPlugin] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/html"),
  ]);
  return prettier.format(source, { parser: "html", plugins: [htmlPlugin], printWidth: 100 });
}

export function CodeEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    view.current = new EditorView({
      parent: host.current!,
      doc: value,
      extensions: [
        basicSetup,
        html(),
        htmlErrors,
        lintGutter(),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) change.current(update.state.doc.toString());
        }),
      ],
    });
    return () => view.current?.destroy();
    // The editor owns the text after mounting.
  }, []);

  // Take over changes made elsewhere, such as a file upload.
  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  const command = (run: (v: EditorView) => unknown) => () => {
    if (view.current) {
      run(view.current);
      view.current.focus();
    }
  };

  return (
    <>
      <div className="ga-actions" style={{ marginBottom: 8 }}>
        <button type="button" className="ga-btn ga-small" onClick={command(undo)}>
          Undo
        </button>
        <button type="button" className="ga-btn ga-small" onClick={command(redo)}>
          Redo
        </button>
        <button type="button" className="ga-btn ga-small" onClick={command(openSearchPanel)}>
          Find and replace
        </button>
        <button
          type="button"
          className="ga-btn ga-small"
          onClick={() =>
            void format(value)
              .then(onChange)
              .catch(() => alert("Fix the HTML errors before formatting."))
          }
        >
          Format
        </button>
      </div>
      <div className="ga-code" ref={host} />
    </>
  );
}
