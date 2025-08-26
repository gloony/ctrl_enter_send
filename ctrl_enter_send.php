<?php
/**
 * Roundcube plugin: Ctrl/Cmd+Enter to send message in TinyMCE
 * Loads a small JS on the compose screen only.
 */
class ctrl_enter_send extends rcube_plugin
{
    public $task = 'mail';

    public function init()
    {
        // Load early on any mail page; we’ll filter for the compose action below
        $this->add_hook('render_page', [$this, 'maybe_include']);
    }

    public function maybe_include($args)
    {
        $rcmail = rcmail::get_instance();
        if ($rcmail->action === 'compose') {
            // Adds <script> tag for plugins/ctrl_enter_send/compose-shortcuts.js
            $this->include_script('compose-shortcuts.js');
        }
        return $args;
    }
}
