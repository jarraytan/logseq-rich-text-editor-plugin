import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import { MathExtension } from "../extensions/MathExtension";
import { Marquee } from "../extensions/MarqueeExtension";

// 弹窗编辑器和后台代理编辑器共用同一套扩展，避免格式行为分叉。
// 注意：StarterKit v3 已内置 Link，TextStyleKit 已内置 Color，
// 不能再单独注册，否则 Tiptap 会报 Duplicate extension names 且后注册者覆盖前者。
export function createEditorExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      bulletList: { keepMarks: true, keepAttributes: false },
      orderedList: { keepMarks: true, keepAttributes: false },
      underline: true,
      link: { openOnClick: false },
    }),
    Image.configure({ inline: true, allowBase64: true }),
    Highlight.configure({ multicolor: false }),
    MathExtension.configure({ editor: null }),
    TextStyleKit.configure({
      textStyle: { mergeNestedSpanStyles: true },
      color: { types: ["textStyle"] },
      backgroundColor: { types: ["textStyle"] },
    }),
    Marquee,
  ];
}

export const EDITOR_PROPS = {
  attributes: {
    class: "prose prose-sm focus:outline-none max-w-none",
    spellcheck: "false",
  },
};
