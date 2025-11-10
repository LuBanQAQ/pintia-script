// ==UserScript==
// @name         PTA 粘贴助手
// @namespace    http://tampermonkey.net/
// @version      1.2.0
// @description  仅保留 Ctrl+V 从剪贴板粘贴到 PTA 编辑器的功能；无悬浮窗、无菜单配置、无多余功能。
// @author       你
// @match        https://pintia.cn/problem-sets/*/exam/problems/*
// @grant        GM_setClipboard
// @require      https://cdn.jsdelivr.net/npm/sweetalert2@11
// ==/UserScript==

(function () {
  'use strict';

  const SCRIPT_NAME = 'PTA 粘贴助手';
  const SCRIPT_VERSION = '1.2.0';

  // 仅保留与粘贴相关的选择器
  const CODE_EDITOR_SELECTOR = 'div.cm-content[role="textbox"]';

  function log(message) { console.log(`[${SCRIPT_NAME} ${SCRIPT_VERSION}] ${message}`); }
  function warn(message) { console.warn(`[${SCRIPT_NAME} ${SCRIPT_VERSION}] ${message}`); }
  function error(message, errObj) { console.error(`[${SCRIPT_NAME} ${SCRIPT_VERSION}] ${message}`, errObj || ''); }

  // 从原脚本提取并轻改：移除了与AI/流程无关的依赖，仅保留提示
  function pasteCodeUsingInsertHTML(code, { suppressSwal = false } = {}) {
    const cmContent = document.querySelector(CODE_EDITOR_SELECTOR) || document.querySelector('.cm-editor .cm-content[role="textbox"]');
    const cmRoot = cmContent?.closest('.cm-editor') || document.querySelector('.cm-editor');

    if (!cmContent || !cmRoot) {
      warn('未找到 CodeMirror 编辑器 DOM，回退为剪贴板复制。');
      if (!suppressSwal) Swal.fire('编辑器未找到','代码已复制到剪贴板，请手动粘贴。','error');
      if (typeof GM_setClipboard === 'function') GM_setClipboard(code);
      return false;
    }

    // 1) 首选：直接使用 CodeMirror 6 的 EditorView (若可获取)
    try {
      const view = cmRoot?.cmView?.view || cmContent?.cmView?.view || (cmRoot && cmRoot.cmView && cmRoot.cmView.view);
      if (view && view.state && typeof view.dispatch === 'function') {
        const fullLen = view.state.doc.length;
        view.dispatch({ changes: { from: 0, to: fullLen, insert: code } });
        view.focus();
        cmRoot.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
        cmRoot.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true, inputType: 'insertReplacementText' }));
        cmRoot.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }));
        log('pasteCode: 使用 EditorView.dispatch 完成写入。');
        return true;
      }
    } catch (err) {
      error('尝试使用 CodeMirror EditorView 写入失败', err);
    }

    // 2) 回退：模拟粘贴事件（beforeinput: insertFromPaste）
    try {
      cmContent.focus();
      try { document.execCommand('selectAll'); } catch(_) {}
      const beforeEvt = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertFromPaste',
        data: code
      });
      const handled = cmContent.dispatchEvent(beforeEvt);
      cmContent.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true, inputType: 'insertFromPaste', data: code }));
      cmContent.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
      cmContent.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }));
      if (handled) {
        log('pasteCode: 使用 beforeinput(insertFromPaste) 完成写入。');
        return true;
      }
    } catch (err) {
      error('通过 beforeinput 回退粘贴失败', err);
    }

    // 4) 最终兜底：复制到剪贴板，提示用户手动粘贴
    if (typeof GM_setClipboard === 'function') GM_setClipboard(code);
    if (!suppressSwal) Swal.fire('粘贴失败','已将代码复制到剪贴板，请手动在编辑器中粘贴。','warning');
    warn('所有自动粘贴方式均失败，已复制到剪贴板。');
    return false;
  }

  async function readClipboardText() {
    try {
      const txt = await navigator.clipboard.readText();
      return txt || '';
    } catch (e) {
      error('读取剪贴板失败 (可能需要用户手势/HTTPS 权限)', e);
      throw e;
    }
  }

  // 已删除悬浮窗相关代码

  // Ctrl+V 直接粘贴（可配置开启/关闭）
  function isTextInput(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'input') {
      const type = (el.type || '').toLowerCase();
      return ['text','search','url','tel','password','email','number'].includes(type);
    }
    return tag === 'textarea' || el.isContentEditable;
  }

  function addCtrlVHotkey() {
    document.addEventListener('keydown', async (e) => {
      const isCtrlV = (e.ctrlKey && !e.altKey && e.code === 'KeyV') || (e.metaKey && !e.altKey && e.code === 'KeyV');
      if (!isCtrlV) return;

      // 仅在页面存在编辑器时介入；且当目标不是普通输入框，或在 CodeMirror 内时介入
      const cmContent = document.querySelector(CODE_EDITOR_SELECTOR) || document.querySelector('.cm-editor .cm-content[role="textbox"]');
      const inCM = cmContent && (e.target === cmContent || (e.target && cmContent.contains(e.target)) || (e.target.closest && e.target.closest('.cm-editor')));
      const targetIsEditable = isTextInput(e.target);
      if (!cmContent) return; // 页面上没有编辑器，放行默认粘贴
      if (!inCM && targetIsEditable) return; // 在其它输入框中，放行默认粘贴

      e.preventDefault();
      e.stopPropagation();
      try {
        const code = await readClipboardText();
        if (!code) { Swal.fire('剪贴板为空','请先复制需要粘贴的代码。','info'); return; }
        pasteCodeUsingInsertHTML(code, { suppressSwal: false });
      } catch (_) {
        Swal.fire('读取剪贴板失败','请允许剪贴板权限，或使用 Ctrl+V 手动粘贴。','error');
      }
    }, true);
  }
  // 已删除油猴菜单配置项

  function init() {
    log('初始化粘贴助手 (Ctrl+V 纯粹版)...');
    addCtrlVHotkey();
    log('粘贴助手已就绪。');
  }

  // 主入口
  init();
})();
