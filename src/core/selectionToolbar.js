import { Editor } from "@tiptap/core";
import { createEditorExtensions, EDITOR_PROPS } from "./editorConfig";
import {
  convertHTMLToMarkdown,
  convertMarkdownToHTML,
} from "../extensions/MathExtension";
import { getToolbarVisible } from "./toolbarSettings";
// 与弹框工具栏使用同一批图标资源
import listSvg from "../components/icon/list.svg";
import list2Svg from "../components/icon/list2.svg";
import linkSvg from "../components/icon/link.svg";
import codeSvg from "../components/icon/code.svg";

const TOOLBAR_ID = "logseq-rich-selection-toolbar";
const FIXED_ID = "logseq-rich-fixed-toolbar";
const STYLE_ID = "logseq-rich-selection-toolbar-style";
const DEBUG = true;
const log = (...args) => DEBUG && console.log("[RTE]", ...args);

const iconImg = (src, alt) =>
  `<img src="${src}" alt="${alt}" style="width:18px;height:18px;padding:2px;display:block">`;

// 与 ColorPanel.vue 的预设完全一致，最后一项对应弹框里的“清除颜色/清除背景”
const COLOR_PRESETS = [
  { value: "#000000", label: "默认黑色" },
  { value: "#4A5568", label: "深灰色" },
  { value: "#E53E3E", label: "红色" },
  { value: "#DD6B20", label: "橙色" },
  { value: "#D69E2E", label: "黄色" },
  { value: "#38A169", label: "绿色" },
  { value: "#319795", label: "青色" },
  { value: "#3182CE", label: "蓝色" },
  { value: "#5A67D8", label: "靛蓝" },
  { value: "#805AD5", label: "紫色" },
  { value: "#D53F8C", label: "粉色" },
  { value: "#8B5A2B", label: "棕色" },
];

const BG_PRESETS = [
  { value: "transparent", label: "无背景" },
  { value: "#EDF2F7", label: "浅灰" },
  { value: "#FED7D7", label: "浅红" },
  { value: "#FEEBC8", label: "浅橙" },
  { value: "#FEFCBF", label: "浅黄" },
  { value: "#C6F6D5", label: "浅绿" },
  { value: "#BEE3F8", label: "浅蓝" },
  { value: "#E9D8FD", label: "浅紫" },
  { value: "#FED7E2", label: "浅粉" },
];

const EMOJI_PRESETS = [
  "😊",
  "😂",
  "🥰",
  "😎",
  "🤔",
  "😭",
  "😡",
  "🥳",
  "❤️",
  "👍",
  "👏",
  "🙏",
  "🎉",
  "🔥",
  "✨",
  "💡",
  "📌",
  "⭐",
  "✅",
  "❌",
  "🚀",
  "🌈",
  "🍀",
  "☕",
].map((emoji) => ({ value: emoji, label: emoji, emoji }));

const TEXT_COLOR_ICON =
  '<span style="display:flex;flex-direction:column;align-items:center;line-height:1"><span style="font-size:14px">A</span><span style="width:14px;height:2px;background:#E53E3E"></span></span>';
const BG_COLOR_ICON =
  '<span style="background:#FEFCBF;color:#333;padding:0 3px;border-radius:3px">A</span>';
const HIGHLIGHT_ICON =
  '<span style="background:#FEFCBF;color:#333;padding:0 3px">H</span>';

// 顺序与图标与弹框 Toolbar.vue 一致；popupOnly 表示必须在弹框里完成
export const FLOATING_BUTTONS = [
  { id: "emoji", icon: "😊", title: "插入Emoji", palette: "emoji" },
  { id: "marquee", icon: "✨", title: "文字跑马灯" },
  {
    id: "textColor",
    icon: TEXT_COLOR_ICON,
    title: "文字颜色",
    palette: "textColor",
  },
  { id: "bgColor", icon: BG_COLOR_ICON, title: "背景颜色", palette: "bgColor" },
  {
    id: "bold",
    icon: "<strong>B</strong>",
    title: "加粗 (Ctrl+B)",
    sepBefore: true,
  },
  { id: "italic", icon: "<em>I</em>", title: "斜体 (Ctrl+I)" },
  { id: "strike", icon: "<s>S</s>", title: "删除线" },
  { id: "underline", icon: "_", title: "下划线" },
  { id: "highlight", icon: HIGHLIGHT_ICON, title: "高亮 (^^文本^^)" },
  {
    id: "bulletList",
    icon: iconImg(listSvg, "无序列表"),
    title: "无序列表",
    sepBefore: true,
  },
  { id: "orderedList", icon: iconImg(list2Svg, "有序列表"), title: "有序列表" },
  { id: "taskStatus", icon: "☑", title: "任务状态", palette: "taskStatus", sepBefore: true },
  { id: "priority", icon: "★", title: "优先级", palette: "priority", sepBefore: true },
  {
    id: "link",
    icon: iconImg(linkSvg, "超链接"),
    title: "添加链接",
    sepBefore: true,
  },
  { id: "blockquote", icon: "❝", title: "引用" },
  { id: "code", icon: iconImg(codeSvg, "代码行"), title: "行内代码" },
  { id: "openFull", icon: "✎", title: "在完整编辑器中打开", sepBefore: true },
];

// 这些命令只作用于选中的文字，没有选区时按钮置灰
const SELECTION_REQUIRED = new Set([
  "textColor",
  "bgColor",
  "bold",
  "italic",
  "strike",
  "underline",
  "code",
  "marquee",
  "link",
  "highlight",
]);

// 无选区时直接按 markdown 源码插到当前行行首的符号
const LINE_PREFIX = {
  bulletList: "- ",
  orderedList: "1. ",
  blockquote: "> ",
};

// 任务状态 / 优先级：用下拉菜单选值，按 Logseq 语法改写当前行行首
const TASK_STATUS_PRESETS = [
  { value: "TODO", label: "TODO" },
  { value: "DOING", label: "DOING" },
  { value: "DONE", label: "DONE" },
  { value: "LATER", label: "LATER" },
  { value: "NOW", label: "NOW" },
  { value: "", label: "清除" },
];
const PRIORITY_PRESETS = [
  { value: "[#A]", label: "#A" },
  { value: "[#B]", label: "#B" },
  { value: "[#C]", label: "#C" },
  { value: "", label: "清除" },
];
const LINE_MARKER = new Set(["taskStatus", "priority"]);
// 这些下拉要在打开菜单时锁定光标位置（和 Emoji 一样）
const POSITION_PALETTES = new Set(["emoji", "taskStatus", "priority"]);

// 行首已有的任务状态 / 优先级先剥掉，再按新值重组，
// 避免重复点击时堆成 "TODO DONE xxx" 或 "[#A] [#B] xxx"。
export function rewriteLineMarkers(line, kind, value) {
  let rest = line;
  let task = "";
  let priority = "";
  const markerRe = /^(?:(TODO|DOING|DONE|LATER|NOW)|(\[#[ABC]\]))(?=\s|$)\s*/;
  for (;;) {
    const m = markerRe.exec(rest);
    if (!m) break;
    if (m[1]) task = m[1];
    else priority = m[2];
    rest = rest.slice(m[0].length);
  }
  const oldBodyStart = line.length - rest.length;
  if (kind === "taskStatus") task = value || "";
  else priority = value || "";
  const parts = [];
  if (task) parts.push(task);
  if (priority) parts.push(priority);
  const prefix = parts.length ? parts.join(" ") + " " : "";
  return { newLine: prefix + rest, oldBodyStart, newBodyStart: prefix.length };
}

let proxyEditor = null;
let hostDoc = null;
let toolbarEl = null;
let textarea = null;
let pendingTextarea = null;
let lastSnapshot = null;
// 最后一次在 textarea 里的有效位置（含纯光标），工具条按钮一律用它
let lastCaretSnapshot = null;
let paletteSnapshot = null;
let paletteOpen = false;
let toolbarInteractionUntil = 0;
let hideTimer = null;
let initialized = false;
let floatingEnabled = true;
let fixedEnabled = true;

const INTERACTION_GUARD_MS = 4000;

function beginToolbarInteraction() {
  toolbarInteractionUntil = Date.now() + INTERACTION_GUARD_MS;
}

// 工具条与主文本在同一文档，点工具条会改掉 textarea 选区。
// 交互期间冻结记录，保留最后一次用户真正输入/选择的位置。
function inToolbarInteraction() {
  return Date.now() < toolbarInteractionUntil || paletteOpen;
}

function endToolbarInteraction() {
  toolbarInteractionUntil = 0;
}

// 持续记录：只在焦点仍在 textarea 且不在工具条交互期时才更新。
// uuid 异步补齐，用闭包锁定 rec 防止覆盖到更新后的记录。
function rememberSelection() {
  if (inToolbarInteraction()) return;
  const el = hostDoc?.activeElement;
  if (!el || el.nodeName?.toLowerCase() !== "textarea" || !el.isConnected)
    return;
  const value = el.value;
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? start;
  const selectedText =
    start !== end && value.substring(start, end).trim()
      ? value.substring(start, end)
      : null;
  const prev = lastCaretSnapshot;
  const rec = {
    uuid: prev?.el === el ? prev.uuid : null,
    selectedText,
    before: value.substring(0, start),
    caret: selectedText ? null : start,
    start,
    end: selectedText ? end : start,
    fromTextarea: true,
    el,
    source: value,
  };
  textarea = el;
  lastCaretSnapshot = rec;
  if (!rec.uuid) {
    logseq.Editor.getCurrentBlock()
      .then((b) => {
        if (b?.uuid && lastCaretSnapshot === rec) rec.uuid = b.uuid;
      })
      .catch(() => {});
  }
  const changed =
    !prev ||
    prev.start !== start ||
    prev.end !== end ||
    prev.el !== el ||
    prev.source !== value;
  if (changed) log("记录选区:", start, end, selectedText ? "选区" : "光标");
}

function getHostDocument(allowFallback = true) {
  // 只有真正拿到宿主文档才算缓存成功。回退到 iframe 自身不算，
  // 否则正式版加载过快、首次探测失败时会永久锁死在沙盒里。
  if (hostDoc && hostDoc !== window.document) return hostDoc;
  for (const win of [window.parent, window.top]) {
    try {
      if (
        win &&
        win.document &&
        win.document !== window.document &&
        win.document.body
      ) {
        hostDoc = win.document;
        log("宿主文档已定位:", hostDoc.location?.href);
        return hostDoc;
      }
    } catch (e) {
      log("访问宿主文档失败:", e.message);
    }
  }
  if (!allowFallback) return null;
  hostDoc = window.document;
  log("未能访问宿主文档，退回 iframe 自身");
  return hostDoc;
}

function getProxyEditor() {
  if (proxyEditor) return proxyEditor;
  const el = document.createElement("div");
  el.style.cssText =
    "position:absolute;left:-100000px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;";
  document.body.appendChild(el);
  proxyEditor = new Editor({
    element: el,
    extensions: createEditorExtensions(),
    editorProps: EDITOR_PROPS,
    content: "",
  });
  return proxyEditor;
}

// Logseq 编辑块时是 textarea，直接拿 selectionStart/selectionEnd 的原文片段
function readTextareaSelection() {
  if (!textarea || !textarea.isConnected) return null;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  if (start == null || end == null || start === end) return null;
  const selectedText = textarea.value.substring(start, end);
  if (!selectedText.trim()) return null;
  return {
    start,
    end,
    selectedText,
    before: textarea.value.substring(0, start),
  };
}

// 没有选中文字时，Emoji 要插到光标处
function readTextareaCaret() {
  const ta = getLiveTextarea();
  if (!ta) return null;
  const caret = ta.selectionStart;
  if (caret == null) return null;
  return { caret, before: ta.value.substring(0, caret) };
}

// 纯文本索引 → ProseMirror 位置。必须与 doc.textBetween(0, size, "\n", "") 的
// 分隔符规则一致：只在「上一段是文本、接着遇到块节点」时补一个 \n。
function textIndexToPos(doc, textIndex) {
  let pos = 0;
  let count = 0;
  let separated = true;
  let hit = false;
  doc.nodesBetween(0, doc.content.size, (node, nodePos) => {
    if (hit) return false;
    if (node.isText) {
      const len = node.text?.length || 0;
      if (count + len >= textIndex) {
        pos = nodePos + (textIndex - count);
        hit = true;
        return false;
      }
      count += len;
      separated = false;
    } else if (node.isBlock && !separated && nodePos > 0) {
      count += 1;
      separated = true;
    }
  });
  return hit ? pos : doc.content.size;
}

// 把 markdown 源码片段还原成「Tiptap 渲染后 doc.textBetween 里的纯文本」。
// textarea 的选区是 markdown 源码，可能含 **、`、[ ]( )、<ins>、> 等语法字符；
// 直接拿它去渲染后的纯文本里 indexOf 会永远匹配不上，
// 表现就是「无法把选中文字定位到块内」，且选区被保留后会持续失败。
function stripMarkdownSyntax(text) {
  if (!text) return "";
  let s = text;
  // 公式 / 代码块 / 保护占位符：渲染后是独立节点，纯文本里不含这些符号
  s = s.replace(/```[\s\S]*?```/g, "");
  s = s.replace(/\$\$[\s\S]*?\$\$/g, "");
  s = s.replace(/\$[^$\n]+\$/g, "");
  s = s.replace(/※※※[A-Z]+※\d*※※※/g, "");
  // 图片（渲染后无文本）与链接
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  // 行内代码、粗体、斜体、删除线
  s = s.replace(/`([^`\n]*)`/g, "$1");
  s = s.replace(/(\*\*|__)(.*?)\1/g, "$2");
  s = s.replace(/~~(.*?)~~/g, "$1");
  s = s.replace(/\^\^([^\^\n]+?)\^\^/g, "$1");
  s = s.replace(/==([^=\n]+?)==/g, "$1");
  s = s.replace(/(\*|_)(.*?)\1/g, "$2");
  // 下划线 / 颜色 / 跑马灯等内联 HTML
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, "");
  s = s.replace(/@@html:\s*/g, "").replace(/@@/g, "");
  // 行首的标题、引用、列表标记
  s = s.replace(
    /^[ \t]{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+|(?:TODO|DOING|DONE|LATER|NOW)\s+|\[#[ABC]\]\s*)/gm,
    "",
  );
  // 残留的孤立语法字符
  s = s.replace(/[*_~`]/g, "");
  return s;
}

function mapSelectionToEditor(editor, snapshot) {
  const doc = editor.state.doc;
  const size = doc.content.size;
  const fullText = doc.textBetween(0, size, "\n", "");
  const source = snapshot.source || "";
  const { start, end } = snapshot;
  const selectedText = snapshot.selectedText || "";
  const before = snapshot.before || "";

  // 1) 偏移法：把 markdown 源码的起止偏移换算成渲染纯文本的偏移。
  //    重复文字、含语法字符的选区都能精确定位，不依赖文本唯一性。
  if (source && start != null && end != null && end > start) {
    const plainSel = stripMarkdownSyntax(source.slice(start, end));
    const from = stripMarkdownSyntax(source.slice(0, start)).length;
    const to = from + plainSel.length;
    if (plainSel.trim() && fullText.slice(from, to) === plainSel) {
      log("选区映射(偏移):", from, to, JSON.stringify(plainSel));
      return {
        from: textIndexToPos(doc, from),
        to: textIndexToPos(doc, to),
      };
    }
  }

  // 2) 文本匹配：先精确匹配原文，再用剥离语法后的文本重试；
  //    上下文同样剥离，保证加粗/链接/列表/引用等格式块里也能定位。
  const raw = selectedText.trim();
  const plain = stripMarkdownSyntax(selectedText).trim();
  const needles = [];
  if (raw) needles.push(raw);
  if (plain && plain !== raw) needles.push(plain);

  for (const needle of needles) {
    if (!needle) continue;
    const matches = [];
    let idx = fullText.indexOf(needle);
    while (idx !== -1) {
      matches.push(idx);
      idx = fullText.indexOf(needle, idx + 1);
    }
    if (!matches.length) continue;

    let chosen = matches[0];
    if (matches.length > 1) {
      const contexts = [
        stripMarkdownSyntax(before).slice(-12),
        before.slice(-12),
      ];
      for (const ctx of contexts) {
        if (!ctx) continue;
        const hit = matches.find(
          (p) => fullText.slice(Math.max(0, p - ctx.length), p) === ctx,
        );
        if (hit != null) {
          chosen = hit;
          break;
        }
      }
    }
    log(
      "选区映射(文本):",
      chosen,
      chosen + needle.length,
      JSON.stringify(needle),
    );
    return {
      from: textIndexToPos(doc, chosen),
      to: textIndexToPos(doc, chosen + needle.length),
    };
  }

  // 3) 空白无关匹配：convertMarkdownToHTML 处理 <ins>/内联 HTML 标签时会
  //    连标签两侧的空格一起吃掉，源码与渲染纯文本的空白对不上。
  //    建立「去空白文本 → 原始索引」映射后再找一次。
  const compactChars = [];
  const compactMap = [];
  for (let i = 0; i < fullText.length; i++) {
    if (!/\s/.test(fullText[i])) {
      compactChars.push(fullText[i]);
      compactMap.push(i);
    }
  }
  const compactText = compactChars.join("");
  for (const needle of needles) {
    const key = needle.replace(/\s+/g, "");
    if (!key) continue;
    const at = compactText.indexOf(key);
    if (at === -1) continue;
    const from = compactMap[at];
    const to = compactMap[at + key.length - 1] + 1;
    log("选区映射(去空白):", from, to, JSON.stringify(key));
    return {
      from: textIndexToPos(doc, from),
      to: textIndexToPos(doc, to),
    };
  }

  log("markdown 内找不到选中文本:", selectedText.slice(0, 40));
  return null;
}

// 把 textarea 的光标位置映射到代理编辑器。用光标前的上下文文本定位，
// 因为 markdown 源码里的 **、` 等语法字符不会出现在文档纯文本里。
function mapCaretToEditor(editor, before) {
  const doc = editor.state.doc;
  const fullText = doc.textBetween(0, doc.content.size, "\n", "");
  const ctx = (before || "").slice(-16);
  // 没有光标上下文（块未进入编辑态）时追加到块末尾
  if (!ctx) return Math.max(1, doc.content.size - 1);
  const idx = fullText.lastIndexOf(ctx);
  if (idx < 0) return null;
  return textIndexToPos(doc, idx + ctx.length);
}

const COMMANDS = {
  bold: (e) => e.chain().toggleBold().run(),
  italic: (e) => e.chain().toggleItalic().run(),
  underline: (e) => e.chain().toggleUnderline().run(),
  strike: (e) => e.chain().toggleStrike().run(),
  highlight: (e) => e.chain().toggleHighlight().run(),
  code: (e) => e.chain().toggleCode().run(),
  marquee: (e) => e.chain().toggleMarquee().run(),
  // 弹框里黑色 = 清除颜色，透明 = 清除背景
  textColor: (e, value) =>
    value === "#000000"
      ? e.chain().unsetColor().run()
      : e.chain().setColor(value).run(),
  bgColor: (e, value) =>
    value === "transparent"
      ? e.chain().unsetBackgroundColor().run()
      : e.chain().setBackgroundColor(value).run(),
  emoji: (e, value) => e.chain().insertContent(value).run(),
  bulletList: (e) => e.chain().toggleBulletList().run(),
  orderedList: (e) => e.chain().toggleOrderedList().run(),
  blockquote: (e) => e.chain().toggleBlockquote().run(),
  link: (e, value) =>
    value ? e.chain().setLink({ href: value }).run() : false,
};

// Logseq 的插件 iframe 里 window.prompt 被禁用（Electron 会报
// "prompt() is not supported"）。自己往宿主文档注入一个输入面板。
function showPrompt({ title, defaultValue = "", placeholder = "" }) {
  return new Promise((resolve) => {
    const doc = hostDoc;
    const overlay = doc.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;";

    const box = doc.createElement("div");
    box.style.cssText =
      "width:420px;max-width:90vw;padding:16px;border-radius:8px;background:var(--ls-primary-background-color,#fff);color:var(--ls-primary-text-color,#333);box-shadow:0 8px 32px rgba(0,0,0,.3);font-family:inherit;";

    const label = doc.createElement("div");
    label.textContent = title;
    label.style.cssText = "font-size:14px;font-weight:600;margin-bottom:10px;";
    box.appendChild(label);

    const input = doc.createElement("input");
    input.type = "text";
    input.value = defaultValue;
    input.placeholder = placeholder;
    input.style.cssText =
      "width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--ls-border-color,#ccc);border-radius:4px;background:var(--ls-secondary-background-color,#fff);color:inherit;font:inherit;";
    box.appendChild(input);

    const actions = doc.createElement("div");
    actions.style.cssText =
      "display:flex;justify-content:flex-end;gap:8px;margin-top:14px;";
    const cancel = doc.createElement("button");
    cancel.type = "button";
    cancel.textContent = "取消";
    const ok = doc.createElement("button");
    ok.type = "button";
    ok.textContent = "确定";
    [cancel, ok].forEach((btn) => {
      btn.style.cssText =
        "padding:6px 16px;border:1px solid var(--ls-border-color,#ccc);border-radius:4px;background:var(--ls-secondary-background-color,#f5f5f5);color:inherit;cursor:pointer;font:inherit;";
    });
    ok.style.cssText += "background:#4a90e2;color:#fff;border-color:#4a90e2;";
    actions.append(cancel, ok);
    box.appendChild(actions);
    overlay.appendChild(box);

    const finish = (value) => {
      overlay.remove();
      resolve(value);
    };
    cancel.addEventListener("click", () => finish(null));
    ok.addEventListener("click", () => finish(input.value.trim() || null));
    overlay.addEventListener("mousedown", (e) => {
      if (e.target === overlay) finish(null);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") finish(input.value.trim() || null);
      if (e.key === "Escape") finish(null);
    });

    doc.body.appendChild(overlay);
    input.focus();
    input.select();
  });
}

// 不再在点击按钮的瞬间读选区：那时工具条已经改掉了 textarea 的选区。
// 直接取持续记录的最后一次有效位置。
function currentRecordedSnapshot() {
  return lastCaretSnapshot ? { ...lastCaretSnapshot } : null;
}

function getLiveTextarea() {
  if (pendingTextarea?.isConnected) return pendingTextarea;
  if (textarea && textarea.isConnected) return textarea;
  const active = hostDoc?.activeElement;
  if (active && active.nodeName?.toLowerCase() === "textarea") {
    textarea = active;
    return textarea;
  }
  return null;
}

// React 受控 textarea：直接改 value 不会触发 React 状态更新，
// 必须用原型上的原生 setter 再派发 input 事件，KEF 才会接管新内容。
function syncTextareaValue(ta, value, selStart, selEnd) {
  if (!ta || !ta.isConnected) return false;
  try {
    const win = hostDoc.defaultView;
    const setter = Object.getOwnPropertyDescriptor(
      win.HTMLTextAreaElement.prototype,
      "value",
    )?.set;
    if (setter) setter.call(ta, value);
    else ta.value = value;
    ta.dispatchEvent(new win.Event("input", { bubbles: true }));
    ta.focus();
    ta.setSelectionRange(selStart, selEnd);
    log("textarea 已同步", selStart, selEnd);
    return true;
  } catch (e) {
    log("textarea 同步失败:", e.message);
    return false;
  }
}

async function applySnapshot(snapshot, commandId, args = {}) {
  if (!snapshot?.uuid) {
    logseq.UI.showMsg("没拿到块信息，请重新选中文字", "warning");
    return false;
  }
  const blockEntity = await logseq.Editor.getBlock(snapshot.uuid);
  if (!blockEntity) {
    logseq.UI.showMsg("找不到对应块", "warning");
    return false;
  }

  // 弹输入框前保存 textarea 引用，输入框抢焦点后仍能拿到实时文本
  const ta = snapshot.el?.isConnected ? snapshot.el : getLiveTextarea();
  pendingTextarea = null;
  // 编辑中的块以 textarea 实时文本为准，数据库里的可能是旧值
  const source = ta ? ta.value : blockEntity.content;
  log("源文本:", source, "选区偏移:", snapshot.start, snapshot.end);

  const editor = getProxyEditor();
  editor.commands.setContent(convertMarkdownToHTML(source));

  if (snapshot.selectedText) {
    const mapped = mapSelectionToEditor(editor, { ...snapshot, source });
    if (!mapped) {
      logseq.UI.showMsg(
        "无法把选中文字定位到块内，请改用完整编辑器",
        "warning",
      );
      return false;
    }
    editor.chain().setTextSelection(mapped).run();
    log("选区映射:", mapped);
  } else {
    // Emoji 是插入语义：没有选区时插到当前光标处，而不是替换整块
    if (commandId === "emoji") {
      const caret = mapCaretToEditor(editor, snapshot.before);
      if (caret == null) {
        logseq.UI.showMsg("无法定位光标，请在弹框中插入 Emoji", "warning");
        return false;
      }
      editor.chain().setTextSelection(caret).run();
      log("光标映射:", caret);
    } else {
      editor.chain().selectAll().run();
    }
  }

  const run = COMMANDS[commandId];
  if (!run) {
    log("未知命令:", commandId);
    return false;
  }
  if (!run(editor, args.value)) {
    log("命令执行返回 false:", commandId);
    return false;
  }

  const markdown = convertHTMLToMarkdown(editor.getHTML());
  log("新内容:", markdown);
  if (!markdown) {
    logseq.UI.showMsg("转换结果为空，已中止", "error");
    return false;
  }
  if (markdown === source) {
    log("内容无变化:", commandId);
  }

  await logseq.Editor.updateBlock(snapshot.uuid, markdown);

  // 关键：块还在编辑中，必须把新文本灌回 textarea，
  // 否则失焦时 KEF 会用旧文本回写，把改动覆盖掉。
  if (ta) {
    if (commandId === "emoji" && !snapshot.selectedText) {
      const caretPos =
        (snapshot.caret ?? snapshot.start ?? 0) + (args.value || "").length;
      syncTextareaValue(ta, markdown, caretPos, caretPos);
    } else {
      // 写回后 markdown 里已加上 **、`、[ ]( ) 等标记，拿含语法字符的
      // 原选区文本去 indexOf 会找不到，选区会落到错误位置并污染下一次操作。
      // 用剥离语法后的纯文字定位，恢复的选区只包住文字本身。
      const plainSel = stripMarkdownSyntax(snapshot.selectedText || "");
      const searchFrom = Math.max(0, (snapshot.start || 0) - 8);
      const idx = plainSel ? markdown.indexOf(plainSel, searchFrom) : -1;
      const from = idx >= 0 ? idx : (snapshot.start ?? 0);
      const to =
        idx >= 0
          ? idx + plainSel.length
          : (snapshot.end ?? from) + (markdown.length - source.length);
      syncTextareaValue(ta, markdown, from, to);
    }
  }
  return true;
}

export async function applyCommand(commandId, args = {}, snapshot = null) {
  try {
    let target = snapshot;
    // Emoji / 列表 / 引用一律用持续记录的最后一次有效位置，
    // 不用点击瞬间的实时选区（点工具条时 textarea 选区已被抢走）。
    const recorded =
      commandId === "emoji" || LINE_MARKER.has(commandId)
        ? paletteSnapshot || currentRecordedSnapshot()
        : LINE_PREFIX[commandId]
          ? currentRecordedSnapshot()
          : null;
    if (recorded) {
      if (commandId === "emoji" || LINE_MARKER.has(commandId)) paletteSnapshot = null;
      let uuid = recorded.uuid || lastSnapshot?.uuid;
      if (!uuid) {
        const b = await logseq.Editor.getCurrentBlock();
        uuid = b?.uuid;
      }
      if (uuid) {
        target = { ...recorded, uuid };
        log(
          "使用记录位置:",
          commandId,
          recorded.start,
          recorded.end,
          "block:",
          uuid,
        );
      }
    }
    if (!target) {
      const sel = readTextareaSelection();
      const caret = sel ? null : readTextareaCaret();
      const block = await logseq.Editor.getCurrentBlock();
      if (!block) {
        logseq.UI.showMsg("请先选中一段文字或一个块", "warning");
        return false;
      }
      target = {
        uuid: block.uuid,
        selectedText: sel?.selectedText || null,
        before: sel?.before ?? caret?.before ?? null,
        caret: caret?.caret ?? null,
        start: sel?.start ?? caret?.caret ?? null,
        end: sel?.end ?? caret?.caret ?? null,
        fromTextarea: !!sel || !!caret,
      };
    }
    // Emoji 是纯文本，直接按 textarea 的 markdown 光标偏移插入。
    // 代理编辑器里是渲染后的纯文本，markdown 语法字符会对不上，
    // 用上下文映射会插错位置（通常退化到块末尾）。
    if (
      commandId === "emoji" &&
      !target.selectedText &&
      target.caret != null &&
      args.value
    ) {
      const ta = target.el?.isConnected ? target.el : getLiveTextarea();
      const blockEntity = await logseq.Editor.getBlock(target.uuid);
      const source = ta
        ? ta.value
        : (target.source ?? blockEntity?.content ?? "");
      const insertAt = Math.max(0, Math.min(target.caret, source.length));
      const markdown =
        source.slice(0, insertAt) + args.value + source.slice(insertAt);
      await logseq.Editor.updateBlock(target.uuid, markdown);
      if (ta) {
        const caretAfter = insertAt + args.value.length;
        syncTextareaValue(ta, markdown, caretAfter, caretAfter);
      }
      log("Emoji 直接插入:", insertAt, args.value);
      return true;
    }

    // 任务状态 / 优先级：按最后一次光标位置改写当前行行首，复用已有标记。
    if (LINE_MARKER.has(commandId) && args.value !== undefined) {
      const ta = target.el?.isConnected ? target.el : getLiveTextarea();
      const blockEntity = await logseq.Editor.getBlock(target.uuid);
      const source = ta
        ? ta.value
        : (target.source ?? blockEntity?.content ?? "");
      const caret = target.caret ?? target.start ?? source.length;
      const lineStart = source.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
      const nextNewline = source.indexOf("\n", caret);
      const lineEnd = nextNewline === -1 ? source.length : nextNewline;
      const line = source.slice(lineStart, lineEnd);
      const { newLine, oldBodyStart, newBodyStart } = rewriteLineMarkers(
        line,
        commandId,
        args.value,
      );
      const markdown =
        source.slice(0, lineStart) + newLine + source.slice(lineEnd);
      await logseq.Editor.updateBlock(target.uuid, markdown);
      if (ta) {
        const oldOffset = Math.max(0, Math.min(caret - lineStart, line.length));
        const bodyOffset = Math.max(0, oldOffset - oldBodyStart);
        const caretAfter = lineStart + newBodyStart + bodyOffset;
        syncTextareaValue(ta, markdown, caretAfter, caretAfter);
      }
      log("行首标记:", commandId, args.value || "(清除)", lineStart);
      return true;
    }

    // 无序列表 / 有序列表 / 引用：没有选区时按 markdown 源码把符号插到当前行行首。
    // 与 Emoji 一样直接改 textarea，避免代理编辑器把整个块当成一整行处理。
    if (LINE_PREFIX[commandId] && !target.selectedText) {
      const ta = target.el?.isConnected ? target.el : getLiveTextarea();
      const blockEntity = await logseq.Editor.getBlock(target.uuid);
      const source = ta
        ? ta.value
        : (target.source ?? blockEntity?.content ?? "");
      const caret = target.caret ?? target.start ?? source.length;
      const lineStart = source.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
      const prefix = LINE_PREFIX[commandId];
      const markdown =
        source.slice(0, lineStart) + prefix + source.slice(lineStart);
      await logseq.Editor.updateBlock(target.uuid, markdown);
      if (ta) {
        const caretAfter = caret + prefix.length;
        syncTextareaValue(ta, markdown, caretAfter, caretAfter);
      }
      log("行首插入符号:", commandId, lineStart, prefix);
      return true;
    }

    const ok = await applySnapshot(target, commandId, args);
    log("命令执行:", commandId, ok);
    return ok;
  } catch (error) {
    console.error("applyCommand failed", error);
    logseq.UI.showMsg("编辑失败：" + error.message, "error");
    return false;
  } finally {
    // 写回后延迟解冻，避免紧随的 selectionchange 把刚恢复的光标当成新记录
    setTimeout(endToolbarInteraction, 150);
  }
}

function injectStyles(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #${TOOLBAR_ID} {
      display: none;
      position: fixed;
      top: 0;
      left: -99999px;
      z-index: 2147483647;
      pointer-events: auto;
      align-items: center;
      flex-wrap: wrap;
      max-width: calc(100vw - 16px);
      gap: 2px;
      padding: 4px;
      background: var(--ls-primary-background-color, #fff);
      border: 1px solid var(--ls-border-color, #d0d7de);
      border-radius: 6px;
      box-shadow: 0 2px 12px rgba(0,0,0,.18);
      font-family: inherit;
      white-space: nowrap;
    }
    #${FIXED_ID} {
      display: flex;
      /* 挂在宿主主体容器，z-index:1，让宿主下拉菜单盖过本条。 */
      position: fixed;
      top: 44px;
      right: 10px;
      max-width: calc(100vw - 20px);
      z-index: 1;
      align-items: center;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 2px;
      padding: 3px 5px;
      background: var(--ls-primary-background-color, #fff);
      border: none;
      border-radius: 0;
      box-shadow: none;
      font-family: inherit;
      white-space: nowrap;
    }
    #${FIXED_ID} .rte-btn {
      border: 1px solid transparent;
      border-radius: 0;
    }
    #${FIXED_ID} .rte-btn:hover {
      background: var(--ls-secondary-background-color, #eef2f6);
      border-color: var(--ls-border-color, #d0d7de);
    }
    #${FIXED_ID} .rte-palette {
      border-radius: 0;
      box-shadow: none;
    }
    .rte-btn {
      min-width: 26px;
      height: 26px;
      padding: 0 5px;
      border: 1px solid transparent;
      border-radius: 4px;
      background: transparent;
      color: var(--ls-primary-text-color, #333);
      font-size: 13px;
      line-height: 24px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .rte-btn:hover {
      background: var(--ls-secondary-background-color, #eef2f6);
      border-color: var(--ls-border-color, #d0d7de);
    }
    .rte-sep {
      width: 1px;
      height: 18px;
      margin: 0 2px;
      background: var(--ls-border-color, #d0d7de);
    }
    .rte-palette {
      display: none;
      position: absolute;
      top: 34px;
      left: 0;
      z-index: 2147483647;
      gap: 3px;
      flex-wrap: wrap;
      max-width: 300px;
      padding: 5px;
      background: var(--ls-primary-background-color, #fff);
      border: 1px solid var(--ls-border-color, #d0d7de);
      border-radius: 6px;
      box-shadow: 0 2px 12px rgba(0,0,0,.18);
    }
    .rte-palette.open { display: flex; }
    .rte-swatch {
      width: 20px;
      height: 20px;
      border: 1px solid rgba(0,0,0,.15);
      border-radius: 3px;
      cursor: pointer;
      padding: 0;
    }
    .rte-emoji {
      width: 26px;
      height: 26px;
      font-size: 16px;
      background: transparent;
      border-color: transparent;
    }
    .rte-text-swatch {
      width: auto;
      min-width: 24px;
      height: 22px;
      padding: 0 6px;
      font-size: 12px;
      color: var(--ls-primary-text-color, #333);
      background: var(--ls-secondary-background-color, #f5f5f5);
    }
    /* 任务状态 / 优先级下拉单列排布；颜色和 Emoji 面板保持多行网格 */
    .rte-palette-taskStatus,
    .rte-palette-priority {
      flex-direction: column;
      flex-wrap: nowrap;
      max-width: none;
      min-width: 86px;
    }
    .rte-palette-taskStatus .rte-swatch,
    .rte-palette-priority .rte-swatch {
      width: 100%;
      text-align: left;
      border: none;
      border-bottom: 1px solid var(--ls-border-color, #d0d7de);
      border-radius: 0;
      background: transparent;
    }
    .rte-palette-taskStatus .rte-swatch:last-child,
    .rte-palette-priority .rte-swatch:last-child {
      border-bottom: none;
    }
    .rte-btn:disabled {
      opacity: .4 !important;
      cursor: not-allowed !important;
      pointer-events: none !important;
      background: transparent !important;
      border-color: transparent !important;
    }
  `;
  doc.head.appendChild(style);
}

function makeButton(doc, config, onPalette, isFloating) {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = "rte-btn";
  btn.dataset.command = config.id;
  if (config.icon) btn.innerHTML = config.icon;
  else btn.textContent = config.label || config.id;
  btn.title = config.title;
  if (config.style) btn.setAttribute("style", config.style);

  const openFullEditor = () => {
    const uuid = lastSnapshot?.uuid;
    hideToolbar();
    logseq.showMainUI();
    if (uuid) window.richTextEditor?.openSelected?.(uuid);
    else window.richTextEditor?.open?.();
  };

  const activate = async (e) => {
    e.stopPropagation();
    log("按钮触发:", config.id, isFloating ? "浮动条" : "固定条");
    if (config.palette) {
      if (POSITION_PALETTES.has(config.palette)) {
        paletteSnapshot = currentRecordedSnapshot();
        log(
          "面板锁定位置:",
          config.palette,
          paletteSnapshot?.start,
          paletteSnapshot?.end,
        );
      }
      onPalette(config.palette, btn);
      return;
    }
    // 复杂功能统一走“编辑”按钮进完整编辑器，工具条里不再放跳转型按钮
    if (config.id === "openFull") {
      openFullEditor();
      return;
    }
    if (config.id === "link") {
      pendingTextarea = getLiveTextarea();
      const url = await showPrompt({
        title: "请输入链接地址",
        defaultValue: "https://",
        placeholder: "请输入完整的URL地址...",
      });
      if (!url) {
        pendingTextarea = null;
        return;
      }
      applyCommand("link", { value: url }, lastSnapshot);
      if (isFloating) hideToolbar();
      return;
    }
    applyCommand(config.id, {}, lastSnapshot);
    if (isFloating) hideToolbar();
  };

  // 两个工具条都在 mousedown 阶段执行：preventDefault 保住 textarea 选区，
  // 也避免按下到抬起之间 focusout/selectionchange 把按钮置灰导致 click 丢失。
  btn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    beginToolbarInteraction();
    activate(e);
  });
  return btn;
}

function makePalette(doc, kind, presets, commandId, isFloating) {
  const palette = doc.createElement("div");
  palette.className = `rte-palette rte-palette-${kind}`;
  palette.dataset.kind = kind;
  presets.forEach((color) => {
    const swatch = doc.createElement("button");
    swatch.type = "button";
    const textSwatch = kind === "taskStatus" || kind === "priority";
    swatch.className = textSwatch
      ? "rte-swatch rte-text-swatch"
      : color.emoji
        ? "rte-swatch rte-emoji"
        : "rte-swatch";
    swatch.title = color.label;
    if (textSwatch || color.emoji) swatch.textContent = color.label;
    else swatch.style.background = color.value;
    const choose = (e) => {
      e.stopPropagation();
      applyCommand(commandId, { value: color.value }, lastSnapshot);
      closePalettes();
      // 面板关闭后按当前选区恢复按钮状态，不要停留在冻结状态
      updateToolbarButtonStates(!!readTextareaSelection());
      if (isFloating) hideToolbar();
    };
    swatch.addEventListener("mousedown", (e) => {
      e.preventDefault();
      beginToolbarInteraction();
      choose(e);
    });
    palette.appendChild(swatch);
  });
  return palette;
}

function closePalettes() {
  [toolbarEl, fixedEl].forEach((bar) => {
    bar
      ?.querySelectorAll(".rte-palette")
      .forEach((p) => p.classList.remove("open"));
  });
  paletteOpen = false;
}

// 点工具条以外的地方要关掉下拉，并让按钮按当前选区恢复状态
function onOutsideMouseDown(e) {
  if (!paletteOpen) return;
  const target = e.target;
  if (target?.closest?.(`#${TOOLBAR_ID}, #${FIXED_ID}`)) return;
  closePalettes();
  updateToolbarButtonStates(!!readTextareaSelection());
}

let fixedEl = null;

function buildButtons(doc, container, isFloating) {
  FLOATING_BUTTONS.forEach((config) => {
    if (config.sepBefore) {
      const sep = doc.createElement("span");
      sep.className = "rte-sep";
      container.appendChild(sep);
    }
    container.appendChild(
      makeButton(
        doc,
        config,
        (kind, btn) => {
          const target = container.querySelector(
            `.rte-palette[data-kind="${kind}"]`,
          );
          const wasOpen = target?.classList.contains("open");
          closePalettes();
          if (!wasOpen && target) {
            target.classList.add("open");
            // 只冻结按钮状态，不主动启用：Emoji 面板常在无选区时打开，
            // 若在这里强制启用，加粗/字色等按钮会被错误点亮。
            paletteOpen = true;
            const btnRect = btn.getBoundingClientRect();
            const barRect = container.getBoundingClientRect();
            target.style.left = `${Math.max(0, btnRect.left - barRect.left)}px`;
          } else {
            // 再次点击同一按钮收起面板：解除冻结，按当前选区恢复状态
            updateToolbarButtonStates(!!readTextareaSelection());
          }
        },
        isFloating,
      ),
    );
  });
  container.appendChild(
    makePalette(doc, "emoji", EMOJI_PRESETS, "emoji", isFloating),
  );
  container.appendChild(
    makePalette(doc, "textColor", COLOR_PRESETS, "textColor", isFloating),
  );
  container.appendChild(
    makePalette(doc, "bgColor", BG_PRESETS, "bgColor", isFloating),
  );
  container.appendChild(
    makePalette(doc, "taskStatus", TASK_STATUS_PRESETS, "taskStatus", isFloating),
  );
  container.appendChild(
    makePalette(doc, "priority", PRIORITY_PRESETS, "priority", isFloating),
  );
}

// 两个工具条的按钮可用性统一由 textarea 选区驱动。
export function updateToolbarButtonStates(hasSelection) {
  // 下拉面板打开期间冻结状态，保持「打开面板前」的样子：
  // - 有选区时打开字色面板 → 按钮本来是启用的，冻结住，色块才点得到；
  // - 无选区时打开 Emoji 面板 → 按钮本来是置灰的，保持置灰，不误点亮。
  // 点面板/色块会触发 selectionchange/focusout，若此时按瞬时选区刷新，
  // 要么把色块点不到，要么把不该亮的按钮点亮，所以直接早退。
  if (paletteOpen) return;
  const enabled = !!hasSelection;
  [toolbarEl, fixedEl].forEach((bar) => {
    bar?.querySelectorAll("button.rte-btn[data-command]").forEach((btn) => {
      if (SELECTION_REQUIRED.has(btn.dataset.command)) btn.disabled = !enabled;
    });
  });
}

// 弹框里的开关改动后调用；隐藏固定条时保留元素，勾选后可直接恢复。
export function applyToolbarVisibility() {
  floatingEnabled = getToolbarVisible("floating");
  fixedEnabled = getToolbarVisible("fixed");
  if (!floatingEnabled) hideToolbar();
  if (fixedEl) {
    // 清掉旧版本浮层探测误判留下的 inline visibility:hidden
    fixedEl.style.visibility = "";
    fixedEl.style.display = fixedEnabled ? "flex" : "none";
  }
  log("工具条显示状态:", { floating: floatingEnabled, fixed: fixedEnabled });
}

function hideToolbar() {
  if (!toolbarEl) return;
  toolbarEl.style.display = "none";
  toolbarEl.style.left = "-99999px";
  closePalettes();
}

// 用镜像 div 复刻 textarea 排版，量出选区首尾的屏幕坐标（视口坐标）。
// 比 logseq.Editor.getEditingCursorPosition() 的坐标系可靠，且能拿到行高。
function measureCaretRects(ta) {
  try {
    const win = hostDoc.defaultView;
    const cs = win.getComputedStyle(ta);
    const copyProps = [
      "fontFamily",
      "fontSize",
      "fontWeight",
      "fontStyle",
      "letterSpacing",
      "lineHeight",
      "textTransform",
      "wordSpacing",
      "textIndent",
      "textAlign",
      "paddingTop",
      "paddingRight",
      "paddingBottom",
      "paddingLeft",
      "borderTopWidth",
      "borderRightWidth",
      "borderBottomWidth",
      "borderLeftWidth",
      "borderTopStyle",
      "borderRightStyle",
      "borderBottomStyle",
      "borderLeftStyle",
      "boxSizing",
      "tabSize",
    ];
    const mirror = hostDoc.createElement("div");
    copyProps.forEach((p) => {
      mirror.style[p] = cs[p];
    });
    mirror.style.position = "absolute";
    mirror.style.top = "0";
    mirror.style.left = "-99999px";
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.height = "auto";
    mirror.style.overflow = "hidden";
    mirror.style.visibility = "hidden";
    mirror.style.whiteSpace = "pre-wrap";
    mirror.style.wordWrap = "break-word";
    mirror.style.overflowWrap = "break-word";

    const value = ta.value;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const mark = () => {
      const span = hostDoc.createElement("span");
      span.textContent = "\u200b";
      mirror.appendChild(span);
      return span;
    };

    mirror.textContent = value.slice(0, start);
    const startMark = mark();
    const middle = hostDoc.createElement("span");
    middle.textContent = value.slice(start, end) || "\u200b";
    mirror.appendChild(middle);
    const endMark = mark();
    mirror.appendChild(hostDoc.createTextNode(value.slice(end) || "\u200b"));

    hostDoc.body.appendChild(mirror);

    const rect = ta.getBoundingClientRect();
    const borderTop = parseFloat(cs.borderTopWidth) || 0;
    const borderLeft = parseFloat(cs.borderLeftWidth) || 0;
    const lineHeight =
      parseFloat(cs.lineHeight) ||
      Math.round((parseFloat(cs.fontSize) || 16) * 1.5);

    const result = {
      startX: rect.left + borderLeft + startMark.offsetLeft,
      startY: rect.top + borderTop + startMark.offsetTop - ta.scrollTop,
      endX: rect.left + borderLeft + endMark.offsetLeft,
      endY: rect.top + borderTop + endMark.offsetTop - ta.scrollTop,
      lineHeight,
    };
    mirror.remove();
    return result;
  } catch (e) {
    log("光标镜像测量失败:", e.message);
    return null;
  }
}

async function positionToolbar() {
  if (!toolbarEl || !floatingEnabled) return;
  if (!textarea || !textarea.isConnected) {
    hideToolbar();
    return;
  }

  // 必须先显示再取尺寸：display:none 时 offsetHeight 恒为 0
  toolbarEl.style.display = "flex";
  const barWidth = toolbarEl.offsetWidth || 320;
  const barHeight = toolbarEl.offsetHeight || 34;

  let anchor = measureCaretRects(textarea);
  if (!anchor) {
    const curPos = await logseq.Editor.getEditingCursorPosition();
    if (!curPos) {
      log("光标位置获取失败");
      hideToolbar();
      return;
    }
    const baseX = curPos.left + (curPos.rect?.x || 0);
    const baseY = curPos.top + (curPos.rect?.y || 0);
    anchor = {
      startX: baseX,
      startY: baseY,
      endX: baseX,
      endY: baseY,
      lineHeight: 24,
    };
  }

  const view = hostDoc.defaultView || window;
  const viewW = view.innerWidth || 1200;
  const viewH = view.innerHeight || 800;

  const leftEdge = Math.min(anchor.startX, anchor.endX);
  const rightEdge = Math.max(anchor.startX, anchor.endX);
  let x = (leftEdge + rightEdge) / 2 - barWidth / 2;
  x = Math.max(8, Math.min(x, viewW - barWidth - 8));

  // 默认放在选区上方；上方空间不足时翻到选区下方
  let y = anchor.startY - barHeight - 8;
  if (y < 8) y = anchor.endY + anchor.lineHeight + 8;
  y = Math.min(y, viewH - barHeight - 8);

  toolbarEl.style.left = `${Math.round(x)}px`;
  toolbarEl.style.top = `${Math.round(y)}px`;
  log("浮动条定位:", Math.round(x), Math.round(y), anchor);
}

async function onSelectionChange() {
  // 工具条交互期间冻结：不覆盖记录、不清引用、不改按钮状态。
  // 保留冻结前最后一次由用户真实输入/选择产生的位置。
  if (inToolbarInteraction()) return;

  const active = hostDoc?.activeElement;
  const inTextarea =
    active &&
    active.nodeName?.toLowerCase() === "textarea" &&
    active.isConnected;
  if (!inTextarea) {
    textarea = null;
    updateToolbarButtonStates(false);
    hideToolbar();
    return;
  }

  rememberSelection();
  const sel = readTextareaSelection();
  // 固定条在浮动条关闭时也要跟着选区启用/禁用
  updateToolbarButtonStates(!!sel);
  if (!floatingEnabled) return;
  if (!sel) {
    hideToolbar();
    return;
  }
  const block = await logseq.Editor.getCurrentBlock();
  if (!block) {
    hideToolbar();
    return;
  }
  lastSnapshot = {
    uuid: block.uuid,
    selectedText: sel.selectedText,
    before: sel.before,
    start: sel.start,
    end: sel.end,
    fromTextarea: true,
    el: textarea,
  };
  if (lastCaretSnapshot) lastCaretSnapshot.uuid = block.uuid;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(positionToolbar, 30);
}

function onBlur() {
  if (inToolbarInteraction()) return;
  if (!textarea || hostDoc?.activeElement !== textarea) {
    textarea = null;
    updateToolbarButtonStates(false);
    hideToolbar();
  }
}

// 固定条与 Logseq 顶部下拉菜单的层级关系不用探测解决。
// 之前用 MutationObserver 检测宿主浮层再临时隐藏固定条，误判严重：
// Logseq 编辑块时任意常驻的 absolute/fixed + z-index>=1 容器都会被当成菜单，
// 命中后 visibility:hidden 不会自行恢复，固定条直接消失。
// 改用确定性的 DOM 顺序：固定条作为 body 第一个子元素、z-index:0，
// 同层级下后渲染的宿主菜单盖上来；正文是 static，盖不住 fixed 的固定条。

// 插件热重载时旧 iframe 的 JS 上下文会销毁，但注入到主文档的元素不会消失。
// 复用一个旧元素等于复用一堆已失效的事件监听，按钮会完全不响应。
// 因此每次初始化都必须先清干净再重建。
function removeInjected(doc) {
  if (!doc) return;
  doc.getElementById(TOOLBAR_ID)?.remove();
  doc.getElementById(FIXED_ID)?.remove();
  doc.getElementById(STYLE_ID)?.remove();
}

function mountToolbar(doc) {
  removeInjected(doc);
  injectStyles(doc);

  toolbarEl = doc.createElement("div");
  toolbarEl.id = TOOLBAR_ID;
  buildButtons(doc, toolbarEl, true);
  doc.body.appendChild(toolbarEl);

  fixedEl = doc.createElement("div");
  fixedEl.id = FIXED_ID;
  buildButtons(doc, fixedEl, false);
  // 固定条挂在宿主主体容器，z-index:1，由宿主下拉菜单盖过。
  doc.body.appendChild(fixedEl);

  doc.addEventListener("selectionchange", onSelectionChange);
  doc.addEventListener("focusout", onBlur);
  doc.addEventListener("mousedown", onOutsideMouseDown, true);
  // selectionchange 之外再兜底：光标移动、拖选结束、输入后都同步记录位置
  ["keyup", "mouseup", "input"].forEach((ev) =>
    doc.addEventListener(ev, rememberSelection, true),
  );
  const main = doc.getElementById("main-content-container");
  if (main) {
    main.addEventListener(
      "scroll",
      () => {
        hideToolbar();
        clearTimeout(hideTimer);
        hideTimer = setTimeout(positionToolbar, 120);
      },
      { passive: true },
    );
  }
  doc.defaultView?.addEventListener("resize", hideToolbar);
  updateToolbarButtonStates(false);
  applyToolbarVisibility();
  log("挂载完成，宿主:", doc === window.document ? "iframe" : "Logseq 主窗口");
}

export function initSelectionToolbar() {
  if (initialized) return;
  initialized = true;

  // 正式版加载快，logseq.ready() 时宿主 body 可能还没挂好。
  // 一旦回退到 iframe 就再也拿不到选区，必须持续重试直到拿到真宿主。
  const tryMount = (attempt) => {
    const doc = getHostDocument(false);
    if (doc) {
      mountToolbar(doc);
      return;
    }
    if (attempt < 20) {
      setTimeout(() => tryMount(attempt + 1), 150);
    } else {
      // 兜底：真宿主始终不可达时，至少在 iframe 内挂一份不至于完全失效。
      console.warn("[RTE] 无法访问 Logseq 主文档，工具条只能挂在 iframe 内");
      hostDoc = window.document;
      mountToolbar(hostDoc);
    }
  };
  tryMount(0);
}

// 测试环境里没有 logseq 全局，跳过注册即可（插件运行时照常执行）
if (typeof logseq !== "undefined") {
  logseq.beforeunload(() => {
    hostDoc?.removeEventListener("selectionchange", onSelectionChange);
    hostDoc?.removeEventListener("focusout", onBlur);
    hostDoc?.removeEventListener("mousedown", onOutsideMouseDown, true);
    ["keyup", "mouseup", "input"].forEach((ev) =>
      hostDoc?.removeEventListener(ev, rememberSelection, true),
    );
    removeInjected(hostDoc);
    proxyEditor?.destroy();
    proxyEditor = null;
  });
}
