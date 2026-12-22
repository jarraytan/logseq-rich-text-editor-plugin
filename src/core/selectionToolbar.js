import { Editor } from "@tiptap/core";
import { createEditorExtensions, EDITOR_PROPS } from "./editorConfig";
import {
  convertHTMLToMarkdown,
  convertMarkdownToHTML,
} from "../extensions/MathExtension";
import { getToolbarVisible } from "./toolbarSettings";
import listSvg from "../components/icon/list.svg";
import list2Svg from "../components/icon/list2.svg";
import linkSvg from "../components/icon/link.svg";
import codeSvg from "../components/icon/code.svg";

const STYLE_KEY = "rte-toolbar-style";
const FLOATING_KEY = "rte-floating-toolbar";
const FIXED_KEY = "rte-fixed-toolbar";
const DEBUG = true;
const log = (...args) => DEBUG && console.log("[RTE]", ...args);

const iconImg = (src, alt) =>
  `<img src="${src}" alt="${alt}" style="width:18px;height:18px;padding:2px;display:block">`;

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
  "😊", "😂", "🥰", "😎", "🤔", "😭", "😡", "🥳",
  "❤️", "👍", "👏", "🙏", "🎉", "🔥", "✨", "💡",
  "📌", "⭐", "✅", "❌", "🚀", "🌈", "🍀", "☕",
].map((emoji) => ({ value: emoji, label: emoji, emoji }));

const TEXT_COLOR_ICON =
  '<span style="display:flex;flex-direction:column;align-items:center;line-height:1"><span style="font-size:14px">A</span><span style="width:14px;height:2px;background:#E53E3E"></span></span>';
const BG_COLOR_ICON =
  '<span style="background:#FEFCBF;color:#333;padding:0 3px;border-radius:3px">A</span>';
const HIGHLIGHT_ICON =
  '<span style="background:#FEFCBF;color:#333;padding:0 3px">H</span>';

export const FLOATING_BUTTONS = [
  { id: "emoji", icon: "😊", title: "插入Emoji", palette: "emoji" },
  { id: "marquee", icon: "✨", title: "文字跑马灯" },
  { id: "textColor", icon: TEXT_COLOR_ICON, title: "文字颜色", palette: "textColor" },
  { id: "bgColor", icon: BG_COLOR_ICON, title: "背景颜色", palette: "bgColor" },
  { id: "bold", icon: "<strong>B</strong>", title: "加粗 (Ctrl+B)", sepBefore: true },
  { id: "italic", icon: "<em>I</em>", title: "斜体 (Ctrl+I)" },
  { id: "strike", icon: "<s>S</s>", title: "删除线" },
  { id: "underline", icon: "_", title: "下划线" },
  { id: "highlight", icon: HIGHLIGHT_ICON, title: "高亮 (^^文本^^)" },
  { id: "bulletList", icon: iconImg(listSvg, "无序列表"), title: "无序列表", sepBefore: true },
  { id: "orderedList", icon: iconImg(list2Svg, "有序列表"), title: "有序列表" },
  { id: "taskStatus", icon: "☑", title: "任务状态", palette: "taskStatus", sepBefore: true },
  { id: "priority", icon: "★", title: "优先级", palette: "priority", sepBefore: true },
  { id: "link", icon: iconImg(linkSvg, "超链接"), title: "添加链接", sepBefore: true },
  { id: "blockquote", icon: "❝", title: "引用" },
  { id: "code", icon: iconImg(codeSvg, "代码行"), title: "行内代码" },
  { id: "openFull", icon: "✎", title: "在完整编辑器中打开", sepBefore: true },
];

const SELECTION_REQUIRED = new Set([
  "textColor", "bgColor", "bold", "italic", "strike", "underline",
  "code", "marquee", "link", "highlight",
]);

const LINE_PREFIX = {
  bulletList: "- ",
  orderedList: "1. ",
  blockquote: "> ",
};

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
const POSITION_PALETTES = new Set(["emoji", "taskStatus", "priority"]);

const PALETTES = {
  emoji: { presets: EMOJI_PRESETS, command: "emoji" },
  textColor: { presets: COLOR_PRESETS, command: "textColor" },
  bgColor: { presets: BG_PRESETS, command: "bgColor" },
  taskStatus: { presets: TASK_STATUS_PRESETS, command: "taskStatus" },
  priority: { presets: PRIORITY_PRESETS, command: "priority" },
};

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
let lastSnapshot = null;
let lastCaretSnapshot = null;
let paletteSnapshot = null;
let currentPalette = null;
let paletteOwner = null;
let floatingPoint = null;
let initialized = false;
let floatingEnabled = true;
let fixedEnabled = true;
let interactionUntil = 0;

function beginInteraction() {
  interactionUntil = Date.now() + 4000;
}
function inInteraction() {
  return Date.now() < interactionUntil || !!currentPalette;
}
function endInteraction() {
  interactionUntil = 0;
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

function stripMarkdownSyntax(text) {
  if (!text) return "";
  let s = text;
  s = s.replace(/```[\s\S]*?```/g, "");
  s = s.replace(/\$\$[\s\S]*?\$\$/g, "");
  s = s.replace(/\$[^$\n]+\$/g, "");
  s = s.replace(/※※※[A-Z]+※\d*※※※/g, "");
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/`([^`\n]*)`/g, "$1");
  s = s.replace(/(\*\*|__)(.*?)\1/g, "$2");
  s = s.replace(/~~(.*?)~~/g, "$1");
  s = s.replace(/\^\^([^\^\n]+?)\^\^/g, "$1");
  s = s.replace(/==([^=\n]+?)==/g, "$1");
  s = s.replace(/(\*|_)(.*?)\1/g, "$2");
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, "");
  s = s.replace(/@@html:\s*/g, "").replace(/@@/g, "");
  s = s.replace(
    /^[ \t]{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+|(?:TODO|DOING|DONE|LATER|NOW)\s+|\[#[ABC]\]\s*)/gm,
    "",
  );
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

  if (source && start != null && end != null && end > start) {
    const plainSel = stripMarkdownSyntax(source.slice(start, end));
    const from = stripMarkdownSyntax(source.slice(0, start)).length;
    const to = from + plainSel.length;
    if (plainSel.trim() && fullText.slice(from, to) === plainSel) {
      log("选区映射(偏移):", from, to);
      return { from: textIndexToPos(doc, from), to: textIndexToPos(doc, to) };
    }
  }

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
      const contexts = [stripMarkdownSyntax(before).slice(-12), before.slice(-12)];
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
    log("选区映射(文本):", chosen, chosen + needle.length);
    return {
      from: textIndexToPos(doc, chosen),
      to: textIndexToPos(doc, chosen + needle.length),
    };
  }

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
    log("选区映射(去空白):", from, to);
    return { from: textIndexToPos(doc, from), to: textIndexToPos(doc, to) };
  }

  log("markdown 内找不到选中文本:", selectedText.slice(0, 40));
  return null;
}

function mapCaretToEditor(editor, before) {
  const doc = editor.state.doc;
  const fullText = doc.textBetween(0, doc.content.size, "\n", "");
  const ctx = (before || "").slice(-16);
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
    e.chain().setLink({ href: value }).run(),
};

function currentRecordedSnapshot() {
  return lastCaretSnapshot ? { ...lastCaretSnapshot } : null;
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
  // 编辑中的块用 getEditingBlockContent 拿实时文本，
  // 数据库里的 content 可能是旧值。
  let source = snapshot.source;
  if (source == null) {
    try {
      source = (await logseq.Editor.getEditingBlockContent()) || blockEntity.content;
    } catch {
      source = blockEntity.content;
    }
  }
  log("源文本:", source, "选区偏移:", snapshot.start, snapshot.end);

  const editor = getProxyEditor();
  editor.commands.setContent(convertMarkdownToHTML(source));

  if (snapshot.selectedText) {
    const mapped = mapSelectionToEditor(editor, { ...snapshot, source });
    if (!mapped) {
      logseq.UI.showMsg("无法把选中文字定位到块内，请改用完整编辑器", "warning");
      return false;
    }
    editor.chain().setTextSelection(mapped).run();
    log("选区映射:", mapped);
  } else if (commandId === "emoji") {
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
  if (markdown === source) log("内容无变化:", commandId);
  await logseq.Editor.updateBlock(snapshot.uuid, markdown);
  return true;
}

async function getSource(snapshot) {
  if (snapshot?.source != null) return snapshot.source;
  try {
    const live = await logseq.Editor.getEditingBlockContent();
    if (live) return live;
  } catch {
    // 块不在编辑态时用数据库内容
  }
  const blockEntity = snapshot?.uuid
    ? await logseq.Editor.getBlock(snapshot.uuid)
    : null;
  return blockEntity?.content ?? "";
}

export async function applyCommand(commandId, args = {}, snapshot = null) {
  try {
    let target = snapshot;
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
        log("使用记录位置:", commandId, recorded.start, recorded.end, "block:", uuid);
      }
    }
    if (!target) {
      const block = await logseq.Editor.getCurrentBlock();
      if (!block) {
        logseq.UI.showMsg("请先选中一段文字或一个块", "warning");
        return false;
      }
      target = {
        uuid: block.uuid,
        selectedText: lastSnapshot?.selectedText || null,
        before: lastSnapshot?.before ?? null,
        caret: lastSnapshot?.caret ?? null,
        start: lastSnapshot?.start ?? null,
        end: lastSnapshot?.end ?? null,
        source: lastSnapshot?.source ?? null,
      };
    }

    if (commandId === "emoji" && !target.selectedText && target.caret != null && args.value) {
      const source = await getSource(target);
      const insertAt = Math.max(0, Math.min(target.caret, source.length));
      const markdown = source.slice(0, insertAt) + args.value + source.slice(insertAt);
      await logseq.Editor.updateBlock(target.uuid, markdown);
      log("Emoji 直接插入:", insertAt, args.value);
      return true;
    }

    if (LINE_MARKER.has(commandId) && args.value !== undefined) {
      const source = await getSource(target);
      const caret = target.caret ?? target.start ?? source.length;
      const lineStart = source.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
      const nextNewline = source.indexOf("\n", caret);
      const lineEnd = nextNewline === -1 ? source.length : nextNewline;
      const line = source.slice(lineStart, lineEnd);
      const { newLine } = rewriteLineMarkers(line, commandId, args.value);
      const markdown = source.slice(0, lineStart) + newLine + source.slice(lineEnd);
      await logseq.Editor.updateBlock(target.uuid, markdown);
      log("行首标记:", commandId, args.value || "(清除)", lineStart);
      return true;
    }

    if (LINE_PREFIX[commandId] && !target.selectedText) {
      const source = await getSource(target);
      const caret = target.caret ?? target.start ?? source.length;
      const lineStart = source.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
      const prefix = LINE_PREFIX[commandId];
      const markdown = source.slice(0, lineStart) + prefix + source.slice(lineStart);
      await logseq.Editor.updateBlock(target.uuid, markdown);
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
    setTimeout(endInteraction, 150);
  }
}

// ---------- 主文档 UI：全部走 provideUI / provideModel，不碰 iframe 跨域 DOM ----------

const TOOLBAR_CSS = `
  .rte-bar {
    display: flex; align-items: center; flex-wrap: wrap;
    gap: 2px; padding: 4px; font-family: inherit; white-space: nowrap;
    background: var(--ls-primary-background-color, #fff);
    color: var(--ls-primary-text-color, #333);
  }
  .rte-bar-floating {
    border: 1px solid var(--ls-border-color, #d0d7de);
    border-radius: 6px; box-shadow: 0 2px 12px rgba(0,0,0,.18);
  }
  .rte-bar-fixed {
    position: fixed; top: 44px; right: 10px; max-width: calc(100vw - 20px);
    z-index: 1; justify-content: flex-end; padding: 3px 5px;
    border: none; border-radius: 0; box-shadow: none;
  }
  .rte-bar-fixed .rte-btn { border: 1px solid transparent; border-radius: 0; }
  .rte-bar-fixed .rte-btn:hover {
    background: var(--ls-secondary-background-color, #eef2f6);
    border-color: var(--ls-border-color, #d0d7de);
  }
  .rte-bar-fixed .rte-palette { border-radius: 0; box-shadow: none; }
  .rte-btn {
    min-width: 26px; height: 26px; padding: 0 5px;
    border: 1px solid transparent; border-radius: 4px;
    background: transparent; color: var(--ls-primary-text-color, #333);
    font-size: 13px; line-height: 24px; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .rte-btn:hover {
    background: var(--ls-secondary-background-color, #eef2f6);
    border-color: var(--ls-border-color, #d0d7de);
  }
  .rte-sep {
    width: 1px; height: 18px; margin: 0 2px;
    background: var(--ls-border-color, #d0d7de);
  }
  .rte-btn-wrap { position: relative; display: inline-flex; }
  .rte-palette {
    display: none; position: absolute; top: 30px; left: 0;
    z-index: 10; gap: 3px; flex-wrap: wrap;
    width: max-content; max-width: 300px;
    padding: 5px; background: var(--ls-primary-background-color, #fff);
    border: 1px solid var(--ls-border-color, #d0d7de);
    border-radius: 6px; box-shadow: 0 2px 12px rgba(0,0,0,.18);
  }
  .rte-palette.open { display: flex; }
  .rte-swatch {
    width: 20px; height: 20px; border: 1px solid rgba(0,0,0,.15);
    border-radius: 3px; cursor: pointer; padding: 0;
    color: var(--ls-primary-text-color, #333); font-size: 12px;
  }
  .rte-emoji {
    width: 26px; height: 26px; font-size: 16px;
    background: transparent; border-color: transparent;
  }
  .rte-text-swatch {
    width: 100%; min-width: 24px; height: 22px; padding: 0 6px;
    text-align: left; background: var(--ls-secondary-background-color, #f5f5f5);
  }
  .rte-palette-taskStatus, .rte-palette-priority {
    flex-direction: column; flex-wrap: nowrap; max-width: none; min-width: 86px;
  }
  .rte-palette-taskStatus .rte-swatch, .rte-palette-priority .rte-swatch {
    border: none; border-bottom: 1px solid var(--ls-border-color, #d0d7de);
    border-radius: 0; background: transparent;
  }
  .rte-palette-taskStatus .rte-swatch:last-child,
  .rte-palette-priority .rte-swatch:last-child { border-bottom: none; }
  .rte-btn:disabled {
    opacity: .4 !important; cursor: not-allowed !important;
    pointer-events: none !important;
    background: transparent !important; border-color: transparent !important;
  }
`;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function buttonHtml(config, hasSelection, variant) {
  const disabled = SELECTION_REQUIRED.has(config.id) && !hasSelection
    ? " disabled"
    : "";
  const sep = config.sepBefore
    ? '<span class="rte-sep"></span>'
    : "";
  const click = config.palette
    ? `rtePalette_${config.palette}`
    : `rteCommand_${config.id}`;
  const btn = `<button type="button" class="rte-btn" data-on-click="${click}" data-command="${config.id}" data-variant="${variant}" title="${esc(config.title)}"${disabled}>${config.icon || config.label || config.id}</button>`;
  // 下拉面板必须相对触发按钮定位，否则 absolute 会贴到整条工具条的左边缘。
  if (config.palette) {
    return `${sep}<span class="rte-btn-wrap">${btn}${paletteHtml(config.palette, variant)}</span>`;
  }
  return `${sep}${btn}`;
}

function paletteHtml(kind, variant) {
  const def = PALETTES[kind];
  if (!def) return "";
  const open = currentPalette === kind && paletteOwner === variant ? " open" : "";
  const textSwatch = kind === "taskStatus" || kind === "priority";
  const items = def.presets
    .map((preset, i) => {
      const cls = textSwatch
        ? "rte-swatch rte-text-swatch"
        : preset.emoji
          ? "rte-swatch rte-emoji"
          : "rte-swatch";
      const style = textSwatch || preset.emoji ? "" : ` background:${preset.value};`;
      const content = textSwatch || preset.emoji
        ? esc(preset.label)
        : "";
      return `<button type="button" class="${cls}" style="${style}" data-on-click="rtePick_${kind}_${i}" data-variant="${variant}" title="${esc(preset.label)}">${content}</button>`;
    })
    .join("");
  return `<div class="rte-palette rte-palette-${kind}${open}" data-kind="${kind}">${items}</div>`;
}

function toolbarHtml(hasSelection, variant) {
  const buttons = FLOATING_BUTTONS.map((c) => buttonHtml(c, hasSelection, variant)).join("");
  const cls = variant === "fixed" ? "rte-bar rte-bar-fixed" : "rte-bar rte-bar-floating";
  return `<div class="${cls}">${buttons}</div>`;
}

function provideToolbars() {
  const hasSelection = !!lastSnapshot?.selectedText;
  if (floatingEnabled && floatingPoint && hasSelection) {
    log("注入浮动条:", floatingPoint, "hasSelection:", hasSelection);
    // 走 path 模式，避免宿主 float 容器套上拖动条/圆点手柄。
    logseq.provideUI({
      key: FLOATING_KEY,
      path: "body",
      template: toolbarHtml(hasSelection, "floating"),
      style: {
        position: "fixed",
        display: "inline-block",
        left: `${floatingPoint.x}px`,
        top: `${floatingPoint.y}px`,
        maxWidth: "calc(100vw - 16px)",
        zIndex: "1",
      },
    });
  } else {
    logseq.provideUI({ key: FLOATING_KEY, path: "body", template: null });
  }
  // 固定条走 path 模式注入 body，避免 float 容器被宿主套上可拖动浮窗样式。
  if (fixedEnabled) {
    log("注入固定条, hasSelection:", hasSelection);
    logseq.provideUI({
      key: FIXED_KEY,
      path: "body",
      template: toolbarHtml(hasSelection, "fixed"),
    });
  } else {
    logseq.provideUI({ key: FIXED_KEY, path: "body", template: null });
  }
}

function openFullEditor() {
  const uuid = lastSnapshot?.uuid;
  logseq.showMainUI();
  if (uuid) window.richTextEditor?.openSelected?.(uuid);
  else window.richTextEditor?.open?.();
}

function registerModel() {
  const model = {};
  FLOATING_BUTTONS.forEach((config) => {
    if (config.palette) return;
    model[`rteCommand_${config.id}`] = () => {
      beginInteraction();
      if (config.id === "openFull") {
        openFullEditor();
        return;
      }
      applyCommand(config.id, {}, lastSnapshot);
    };
  });
  Object.keys(PALETTES).forEach((kind) => {
    model[`rtePalette_${kind}`] = (e) => {
      beginInteraction();
      const owner = e?.dataset?.variant || null;
      if (POSITION_PALETTES.has(kind)) {
        paletteSnapshot = currentRecordedSnapshot();
      }
      // 同一条工具条上点同一个按钮才收起；切换工具条只展开新的那条。
      if (currentPalette === kind && paletteOwner === owner) {
        currentPalette = null;
        paletteOwner = null;
      } else {
        currentPalette = kind;
        paletteOwner = owner;
      }
      provideToolbars();
    };
    PALETTES[kind].presets.forEach((preset, i) => {
      model[`rtePick_${kind}_${i}`] = () => {
        beginInteraction();
        applyCommand(PALETTES[kind].command, { value: preset.value }, lastSnapshot);
        currentPalette = null;
        paletteOwner = null;
        provideToolbars();
      };
    });
  });
  logseq.provideModel(model);
}

export function updateToolbarButtonStates(hasSelection) {
  // 保留旧签名给外部调用；状态由 provideToolbars 统一重绘。
  provideToolbars();
}

export function applyToolbarVisibility() {
  floatingEnabled = getToolbarVisible("floating");
  fixedEnabled = getToolbarVisible("fixed");
  if (!floatingEnabled) {
    floatingPoint = null;
    stopFloatingWatch();
  }
  log("工具条显示状态:", { floating: floatingEnabled, fixed: fixedEnabled });
  provideToolbars();
}

// ---------- 选区：官方 onInputSelectionEnd，不读宿主 textarea ----------

let floatingWatchTimer = null;
let pendingHideAt = 0;

function hideFloating() {
  if (!floatingPoint) return;
  floatingPoint = null;
  pendingHideAt = 0;
  stopFloatingWatch();
  provideToolbars();
}

function stopFloatingWatch() {
  if (floatingWatchTimer) {
    clearInterval(floatingWatchTimer);
    floatingWatchTimer = null;
  }
  pendingHideAt = 0;
}

function startFloatingWatch() {
  stopFloatingWatch();
  floatingWatchTimer = setInterval(async () => {
    if (!floatingPoint) return stopFloatingWatch();
    if (inInteraction()) {
      pendingHideAt = 0;
      return;
    }
    try {
      const block = await logseq.Editor.getCurrentBlock();
      const cursor = await logseq.Editor.getEditingCursorPosition();
      const rec = lastSnapshot;
      // 退出编辑态或换块 → 视为取消选区。同块内选区塌缩由 onInputSelectionEnd 的
      // hasSelection=false 分支处理；这里不碰 cursor.pos，避免坐标系不一致误伤。
      const gone =
        !block ||
        !cursor ||
        (rec && block.uuid !== rec.uuid);
      if (!gone) {
        pendingHideAt = 0;
        return;
      }
      // 延迟隐藏：给用户点击浮动条按钮留出 mousedown→click 的窗口
      if (!pendingHideAt) {
        pendingHideAt = Date.now() + 350;
        return;
      }
      if (Date.now() >= pendingHideAt) hideFloating();
    } catch {
      // 轮询异常不打断，下次再试
    }
  }, 180);
}

async function onSelectionEnd(e) {
  log("onInputSelectionEnd 触发:", e);
  if (inInteraction()) {
    log("交互期内忽略选区事件");
    return;
  }
  try {
    const { start, end, text, point } = e;
    const hasSelection = start != null && end != null && end > start && !!text?.trim();
    const block = await logseq.Editor.getCurrentBlock();
    if (!block) {
      floatingPoint = null;
      provideToolbars();
      return;
    }
    let source = "";
    try {
      source = (await logseq.Editor.getEditingBlockContent()) || block.content || "";
    } catch {
      source = block.content || "";
    }

    const rec = {
      uuid: block.uuid,
      selectedText: hasSelection ? text : null,
      before: source.slice(0, start ?? 0),
      caret: hasSelection ? null : (start ?? 0),
      start: start ?? 0,
      end: hasSelection ? end : (start ?? 0),
      fromTextarea: false,
      source,
    };
    lastCaretSnapshot = rec;
    lastSnapshot = hasSelection ? rec : null;

    if (hasSelection && point && floatingEnabled) {
      // 工具条放在选区上方，左边缘对齐块文本起点附近，避免溢出视口。
      const x = Math.max(8, Math.round(point.x - 96));
      const y = Math.max(8, Math.round(point.y - 60));
      floatingPoint = { x, y };
      startFloatingWatch();
    } else {
      floatingPoint = null;
      stopFloatingWatch();
    }
    provideToolbars();
    log("选区记录:", { start, end, hasSelection, point });
  } catch (error) {
    console.error("onSelectionEnd failed", error);
  }
}

export function initSelectionToolbar() {
  if (initialized) return;
  initialized = true;
  floatingEnabled = getToolbarVisible("floating");
  fixedEnabled = getToolbarVisible("fixed");

  logseq.provideStyle({ key: STYLE_KEY, style: TOOLBAR_CSS });
  registerModel();
  logseq.Editor.onInputSelectionEnd(onSelectionEnd);
  provideToolbars();
  log("初始化完成（官方 API 模式）");
}

if (typeof logseq !== "undefined") {
  logseq.beforeunload(() => {
    try {
      stopFloatingWatch();
      logseq.provideUI({ key: FLOATING_KEY, path: "body", template: null });
      logseq.provideUI({ key: FIXED_KEY, path: "body", template: null });
      proxyEditor?.destroy();
      proxyEditor = null;
    } catch {
      // 卸载阶段宿主可能已断开，忽略清理异常
    }
  });
}
