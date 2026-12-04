// 两个工具条的显示开关。默认开启，状态持久化在插件 iframe 的 localStorage。
// localStorage 不可用时退回内存，保证开关本身仍然可用。
const PREFIX = "logseq-rich-editor.show";
const memory = {};

function read(kind, fallback) {
  try {
    const value = window.localStorage.getItem(`${PREFIX}.${kind}`);
    if (value === null || value === undefined) return fallback;
    return value === "1";
  } catch (_) {
    return Object.prototype.hasOwnProperty.call(memory, kind)
      ? memory[kind]
      : fallback;
  }
}

function write(kind, value) {
  memory[kind] = value;
  try {
    window.localStorage.setItem(`${PREFIX}.${kind}`, value ? "1" : "0");
  } catch (_) {
    // 存储受限时仅保留本次会话状态
  }
}

export function getToolbarVisible(kind) {
  return read(kind, true);
}

export function setToolbarVisible(kind, visible) {
  const value = !!visible;
  write(kind, value);
  return value;
}
