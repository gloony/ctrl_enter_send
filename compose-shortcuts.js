/*!
 * Roundcube plugin: Ctrl/Cmd+Enter to send message in TinyMCE
 * Registers keyboard shortcuts on the compose editor without patching Roundcube core.
 * Works whether this script loads before or after TinyMCE init.
 */
(function () {
  var REGISTERED_FLAG = '__rc_ctrl_enter_registered';

  /**
   * Attach shortcuts and fallbacks to a TinyMCE editor instance.
   * @param {tinymce.Editor} editor
   */
  function register(editor) {
    if (!editor || editor[REGISTERED_FLAG]) return; // avoid double registration
    editor[REGISTERED_FLAG] = true;

    /**
     * Trigger Roundcube "send" in a resilient way across versions/skins.
     * Some builds expect a props/event object and read props.nocheck.
     */
    function send() {
      if (window.rcmail && typeof rcmail.command === 'function') {
        try {
          // Most common: pass props as 2nd arg
          rcmail.command('send', { nocheck: true });
          return;
        } catch (e1) {
          try {
            // Some builds use the 4th arg as an event-like object
            rcmail.command('send', null, null, { nocheck: true });
            return;
          } catch (e2) {
            // will fallback to clicking the button
          }
        }
      }

      // UI fallback: click the Send button (works across skins)
      if (window.parent && window.parent.$) {
        window.parent.$('.button.send').click();
      } else {
        var btn = document.querySelector('.button.send, button.send');
        if (btn) btn.click();
      }
    }

    // Preferred API (TinyMCE 5/6). Legacy API supported as fallback.
    if (typeof editor.addShortcut === 'function') {
      editor.addShortcut('ctrl+enter', 'Send message', send);
      editor.addShortcut('meta+enter', 'Send message', send); // macOS
    } else if (editor.shortcuts && typeof editor.shortcuts.add === 'function') {
      editor.shortcuts.add('ctrl+13', null, send);
      editor.shortcuts.add('meta+13', null, send);
    }

    // Safety net if shortcut API isn’t available
    editor.on('keydown', function (e) {
      var isEnter = (e.key === 'Enter' || e.keyCode === 13);
      var withMod = e.ctrlKey || e.metaKey;
      if (withMod && isEnter) {
        e.preventDefault();
        send();
      }
    });
  }

  // 1) Official Roundcube extension point (editor.js merges this object).
  window.rcmail_editor_settings = Object.assign(
    window.rcmail_editor_settings || {},
    {
      // Roundcube calls this after it defines its own `conf.setup`.
      setup_callback: function (ed) { register(ed); }
    }
  );

  // 2) Late-binding: if this script loads after TinyMCE init, hook into TinyMCE directly.
  function tryHookTinyMCE() {
    if (!window.tinymce) return false;

    // Register on any existing editors
    if (Array.isArray(tinymce.editors)) {
      tinymce.editors.forEach(register);
    }

    // Register on any future editors
    if (typeof tinymce.on === 'function') {
      tinymce.on('AddEditor', function (e) {
        if (e && e.editor) register(e.editor);
      });
    }

    return true;
    }

  // Try immediately, then retry briefly while TinyMCE loads.
  if (!tryHookTinyMCE()) {
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (tryHookTinyMCE() || tries > 40) { // ~4 seconds
        clearInterval(timer);
      }
    }, 100);
  }
})();
