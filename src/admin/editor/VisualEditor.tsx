import { Extension } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

/** Space under a paragraph or heading, kept as an inline style. */
const Spacing = Extension.create({
  name: "spacing",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          spacing: {
            default: null,
            parseHTML: (el) => el.style.marginBottom || null,
            renderHTML: (attrs) =>
              attrs["spacing"] ? { style: `margin-bottom: ${attrs["spacing"]}` } : {},
          },
        },
      },
    ];
  },
});

/** True when visual editing would drop markup this editor does not understand. */
export const isComplexHtml = (html: string) =>
  /<(div|section|article|aside|figure|picture|video|audio|details|style|span|header|footer|svg)\b|\sclass=/i.test(
    html,
  );

function Toolbar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const chain = () => editor.chain().focus();
  const buttons: [string, () => void][] = [
    ["H2", () => chain().toggleHeading({ level: 2 }).run()],
    ["H3", () => chain().toggleHeading({ level: 3 }).run()],
    ["Paragraph", () => chain().setParagraph().run()],
    ["Bold", () => chain().toggleBold().run()],
    ["Italic", () => chain().toggleItalic().run()],
    ["• List", () => chain().toggleBulletList().run()],
    ["1. List", () => chain().toggleOrderedList().run()],
    ["Quote", () => chain().toggleBlockquote().run()],
    ["Code block", () => chain().toggleCodeBlock().run()],
    ["Divider", () => chain().setHorizontalRule().run()],
    [
      "Link",
      () => {
        const url = prompt(
          "Link address (empty removes the link)",
          editor.getAttributes("link")["href"] ?? "https://",
        );
        if (url === null) return;
        if (url) chain().setLink({ href: url }).run();
        else chain().unsetLink().run();
      },
    ],
    ["Image", onImage],
    ["Table", () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()],
    ["+ Row", () => chain().addRowAfter().run()],
    ["+ Column", () => chain().addColumnAfter().run()],
    ["Delete table", () => chain().deleteTable().run()],
    ["Left", () => chain().setTextAlign("left").run()],
    ["Centre", () => chain().setTextAlign("center").run()],
    ["Right", () => chain().setTextAlign("right").run()],
    ["Undo", () => chain().undo().run()],
    ["Redo", () => chain().redo().run()],
  ];
  const space = (value: string | null) =>
    chain()
      .updateAttributes("paragraph", { spacing: value })
      .updateAttributes("heading", { spacing: value })
      .run();

  return (
    <div className="ga-actions" style={{ marginBottom: 8 }}>
      {buttons.map(([label, run]) => (
        <button type="button" key={label} className="ga-btn ga-small" onClick={run}>
          {label}
        </button>
      ))}
      <select
        className="ga-input"
        style={{ width: "auto", minHeight: 36 }}
        aria-label="Space below"
        onChange={(e) => space(e.target.value || null)}
      >
        <option value="">Spacing: normal</option>
        <option value="0.25em">Tight</option>
        <option value="2.5em">Wide</option>
      </select>
    </div>
  );
}

export function VisualEditor({
  value,
  onChange,
  onImage,
}: {
  value: string;
  onChange: (v: string) => void;
  onImage: () => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      Image,
      TableKit,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Spacing,
    ],
    content: value,
    // Only real edits change the source, so just looking never rewrites it.
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });

  if (!editor) return <p className="ga-muted">Loading editor…</p>;
  return (
    <>
      <Toolbar editor={editor} onImage={onImage} />
      <div className="ga-visual gb-article">
        <EditorContent editor={editor} />
      </div>
    </>
  );
}
