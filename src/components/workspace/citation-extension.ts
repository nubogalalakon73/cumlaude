import { Node } from "@tiptap/core";

export const AcademicCitation = Node.create({
  name: "citation",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      sourceId: { default: null },
      label: { default: "(sitasi)" },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-cumlaude-citation]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", { ...HTMLAttributes, "data-cumlaude-citation": "true", class: "cumlaude-citation" }, HTMLAttributes.label];
  },
  renderText({ node }) {
    return node.attrs.label || "(sitasi)";
  },
});
