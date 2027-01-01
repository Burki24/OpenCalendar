<?php

declare(strict_types=1);

$root = dirname(__DIR__);

$bash = 'bash';
if (PHP_OS_FAMILY === 'Windows') {
    foreach ([
        (getenv('ProgramFiles') ?: 'C:/Program Files') . '/Git/bin/bash.exe',
        (getenv('ProgramFiles(x86)') ?: 'C:/Program Files (x86)') . '/Git/bin/bash.exe',
        (getenv('LOCALAPPDATA') ?: '') . '/Programs/Git/bin/bash.exe'
    ] as $candidate) {
        if (is_file($candidate)) {
            $bash = $candidate;
            break;
        }
    }
}

$commands = [
    ['Verify adjacent appointments and linked synchronization', [PHP_BINARY, 'tests/event-buffers.php']],
    ['Verify adjacent appointment editor controls', ['node', 'tests/event-buffers-ui.js']],
    ['Verify embedded dialog bounds and errors', ['node', 'tests/dialog-embedding.js']],
    ['Verify empty HTML descriptions in event details', ['node', 'tests/empty-html-description.js']],
    ['Verify configurable quick-view buttons', ['node', 'tests/quick-view-buttons.js']],
    ['Verify native calendar fullscreen button', ['node', 'tests/fullscreen-button.js']],
    ['Verify compact toolbar dates', ['node', 'tests/compact-toolbar-date.js']],
    ['Verify moved IPSView output identity', [PHP_BINARY, 'tests/ipsview-moved-output.php']],
    ['Verify private attachment transfers', [PHP_BINARY, 'tests/attachment-transfer.php']],
    ['Verify lazy attachment list and download UI', ['node', 'tests/attachment-ui.js']],
    ['Verify attachment save dialog and download fallback', ['node', 'tests/attachment-save-dialog.js']],
    ['Verify delayed CalDAV attachment list refresh', ['node', 'tests/attachment-upload-wait.js']],
    ['Verify local attachment backup and cleanup', [PHP_BINARY, 'tests/local-attachment-maintenance.php']],
    ['Verify provider attachment access and Microsoft metadata', [PHP_BINARY, 'tests/provider-attachment-access.php']],
    ['Verify Google Calendar attachment metadata and safe links', [PHP_BINARY, 'tests/google-attachment-metadata.php']],
    ['Verify provider attachment uploads', [PHP_BINARY, 'tests/provider-attachment-upload.php']],
    ['Verify provider attachment deletion', [PHP_BINARY, 'tests/provider-attachment-delete.php']],
    ['Verify iCalendar and CalDAV attachment metadata', [PHP_BINARY, 'tests/icalendar-attachment-metadata.php']],
    ['Verify attachment upload admission', [PHP_BINARY, 'tests/attachment-upload-policy.php']],
    ['Verify authoritative local attachment access', [PHP_BINARY, 'tests/local-attachment-access.php']],
    ['Verify Google local attachment owner access', [PHP_BINARY, 'tests/google-local-attachment-access.php']],
    ['Verify attachment owner identities', [PHP_BINARY, 'tests/attachment-owner.php']],
    ['Verify attachment module persistence', [PHP_BINARY, 'tests/local-attachment-persistence.php']],
    ['Verify local attachment storage core', [PHP_BINARY, 'tests/local-attachment-store.php']],
    ['Verify attachment transport policy', [PHP_BINARY, 'tests/attachment-transport.php']],
    ['Verify attachment permission policy', [PHP_BINARY, 'tests/attachment-policy.php']],
    ['Verify attachment module permission gates', [PHP_BINARY, 'tests/attachment-policy-modules.php']],
    ['Verify attachment access security baseline', [PHP_BINARY, 'tests/attachment-access-baseline.php']],
    ['Verify CalDAV cache resource identity', [PHP_BINARY, 'tests/caldav-resource-identity.php']],
    ['Verify IPSView picker TAB navigation', ['node', 'tests/ipsview-tab-navigation.js']],
    ['Verify multi-day event display', ['node', 'tests/multi-day-display.js']],
    ['Verify IPSView date/time picker', ['node', 'tests/datetime-picker.js']],
    ['Verify Microsoft task discovery on first connection', [PHP_BINARY, 'tests/microsoft-task-discovery.php']],
    ['Verify event editor opening and ICS import', ['node', 'tests/event-editor-opening.js']],
    ['Verify event editor duration preservation', ['node', 'tests/event-editor-duration.js']],
    ['Verify local calendar provider and original data', [PHP_BINARY, 'tests/local-calendar-provider.php']],
    ['Verify standalone local calendar runtime', [PHP_BINARY, 'tests/local-calendar-module.php']],
    ['Verify local calendar account, configurator and console export', [PHP_BINARY, 'tests/local-calendar-account.php']],
    ['Verify calendar readiness and view refresh', [PHP_BINARY, 'tests/calendar-readiness.php']],
    ['Verify calendar display color override', [PHP_BINARY, 'tests/calendar-display-color.php']],
    ['Verify vendored helper integrity', ['python3', 'tests/helper_integrity.py']],
    ['Verify DataFlowHelper integration', ['python3', 'tests/data_flow_integration.py']],
    ['Check safe debug integration', [PHP_BINARY, 'tests/debug-integration.php']],
    ['Check RFC recurrence diagnostics', [PHP_BINARY, 'tests/recurrence-diagnostics.php']],
    ['Check provider-neutral RFC recurrence handling', [PHP_BINARY, 'tests/recurrence-rrule.php']],
    ['Check RFC year/week recurrence rules', [PHP_BINARY, 'tests/recurrence-year-week.php']],
    ['Check RFC hour/minute recurrence rules', [PHP_BINARY, 'tests/recurrence-hour-minute.php']],
    ['Check RFC time-aware BYSETPOS rules', [PHP_BINARY, 'tests/recurrence-setpos-time.php']],
    ['Check RFC VTIMEZONE import', [PHP_BINARY, 'tests/vtimezone.php']],
    ['Check timezone and DST hardening', [PHP_BINARY, 'tests/timezone-dst.php']],
    ['Check provider timezone/DST parity', [PHP_BINARY, 'tests/provider-timezone-dst.php']],
    ['Run data load and recurrence stress tests', [PHP_BINARY, '-d', 'memory_limit=512M', 'tests/load-stress.php']],
    ['Check module localization contract', [PHP_BINARY, 'tests/localization.php']],
    ['Verify chunked event transfers', [PHP_BINARY, 'tests/chunked-event-transfer.php']],
    ['Verify current-day event counting', [PHP_BINARY, 'tests/calendar-event-counter.php']],
    ['Verify annual-event metadata and calculations', [PHP_BINARY, 'tests/birthday.php']],
    ['Verify annual-event metadata synchronization', [PHP_BINARY, 'tests/anniversary-metadata-sync.php']],
    ['Verify Calendar View PHP API', [PHP_BINARY, 'tests/calendar-view-api.php']],
    ['Verify calendar configurator cache isolation', [PHP_BINARY, 'tests/configurator-cache.php']],
    ['Verify guided addition of calendars to an existing account', [PHP_BINARY, 'tests/guided-calendar-addition.php']],
    ['Verify Google incremental synchronization', [PHP_BINARY, 'tests/google-incremental-sync.php']],
    ['Verify Microsoft incremental synchronization', [PHP_BINARY, 'tests/microsoft-incremental-sync.php']],
    ['Verify Microsoft incremental synchronization routing', [PHP_BINARY, 'tests/microsoft-full-sync-routing.php']],
    ['Verify Microsoft synchronization diagnostics', [PHP_BINARY, 'tests/microsoft-sync-diagnostics.php']],
    ['Verify Microsoft series-master synchronization', [PHP_BINARY, 'tests/microsoft-series-master-sync.php']],
    ['Verify Microsoft post-write synchronization', [PHP_BINARY, 'tests/microsoft-write-sync.php']],
    ['Verify provider-neutral post-write refresh', [PHP_BINARY, 'tests/post-write-refresh.php']],
    ['Verify provider-neutral post-delete refresh', [PHP_BINARY, 'tests/post-delete-refresh.php']],
    ['Verify confirmed writes and synchronization recovery', [PHP_BINARY, 'tests/write-recovery.php']],
    ['Verify task appointment backend', [PHP_BINARY, 'tests/task-appointments.php']],
    ['Verify provider-native task metadata', [PHP_BINARY, 'tests/task-metadata.php']],
    ['Verify Microsoft To Do provider', [PHP_BINARY, 'tests/microsoft-todo-provider.php']],
    ['Verify Microsoft To Do account gateway', [PHP_BINARY, 'tests/microsoft-todo-gateway.php']],
    ['Verify Microsoft To Do calendar synchronization', [PHP_BINARY, 'tests/microsoft-todo-calendar-sync.php']],
    ['Verify Microsoft To Do task projection', [PHP_BINARY, 'tests/microsoft-todo-projection.php']],
    ['Verify Microsoft To Do calendar writes', [PHP_BINARY, 'tests/microsoft-todo-calendar-write.php']],
    ['Verify task series calendar transfers', [PHP_BINARY, 'tests/task-series-transfer.php']],
    ['Verify task UI behavior', ['node', 'tests/task-ui.js']],
    ['Verify event editor viewport bounds', ['node', 'tests/dialog-viewport.js']],
    ['Verify picker wheel and touch scrolling', ['node', 'tests/picker-scroll.js']],
    ['Verify opt-in scroll diagnostics', ['node', 'tests/scroll-diagnostics.js']],
    ['Verify calendar startup recovery', [PHP_BINARY, 'tests/calendar-startup.php']],
    ['Verify synchronization failure labels', [PHP_BINARY, 'tests/sync-failure-labels.php']],
    ['Verify native client startup and layout', ['node', 'tests/startup-client.js']],
    ['Verify task synchronization recovery', [PHP_BINARY, 'tests/calendar-recovery.php']],
    ['Verify pending task provider lookup', [PHP_BINARY, 'tests/task-pending-lookup.php']],
    ['Verify provider-neutral error contract', [PHP_BINARY, 'tests/provider-error-contract.php']],
    ['Verify realistic provider error handling', [PHP_BINARY, 'tests/provider-real-errors.php']],
    ['Verify provider write parity matrix', [PHP_BINARY, 'tests/write-parity.php']],
    ['Verify Microsoft event-edit identity', [PHP_BINARY, 'tests/microsoft-event-edit.php']],
    ['Verify CalDAV incremental synchronization', [PHP_BINARY, 'tests/caldav-incremental-sync.php']],
    ['Verify iCalendar parsed feed cache', [PHP_BINARY, 'tests/icalendar-parse-cache.php']],
    ['Verify provider parity matrix', [PHP_BINARY, 'tests/provider-parity.php']],
    ['Verify provider-neutral event lookup ranges', [PHP_BINARY, 'tests/event-lookup.php']],
    ['Verify shared calendar provider type mapping', [PHP_BINARY, 'tests/provider-type.php']],
    ['Verify calendar metadata state handling', [PHP_BINARY, 'tests/calendar-metadata.php']],
    ['Run OpenCalendar provider and integration tests', [PHP_BINARY, 'tests/calendar-provider.php']],
    ['Check shared visualization contract', [PHP_BINARY, 'tests/visualization.php']],
    ['Verify calendar Visu Toolkit colors', [PHP_BINARY, 'tests/visu-toolkit.php']],
    ['Verify IPSView font role rendering', [PHP_BINARY, 'tests/ipsview-style-font-rendering.php']],
    ['Verify IPSView Assistant Style Profile V1 E2E', [PHP_BINARY, 'tests/style-profile-e2e.php']],
    ['Verify shared IPSView style configuration', [PHP_BINARY, 'tests/ipsview-style-configuration.php']],
    ['Verify shared IPSView HTML regeneration', [PHP_BINARY, 'tests/ipsview-regeneration.php']],
    ['Verify IPSView documentation contract', [PHP_BINARY, 'tests/ipsview-documentation.php']],
    ['Check visualization UI regression contract', [PHP_BINARY, 'tests/ui-regression.php']],
    ['Run account module structure tests', [PHP_BINARY, 'tests/account-module.php']],
    ['Check public PHPDoc coverage', [PHP_BINARY, 'tests/phpdocs.php']],
    ['Check Symcon Strict compliance', [PHP_BINARY, 'tests/symcon-strict.php']],
    ['Verify live provider E2E harness contract', [PHP_BINARY, 'tests/live-provider-e2e-contract.php']],
    ['Audit Symcon 9.1 Rust runtime boundaries', [PHP_BINARY, 'tests/symcon-9.1-runtime.php']],
    ['Verify OpenCalendar 2.0 -> 3.0 upgrade contract', [PHP_BINARY, 'tests/upgrade-migration.php']],
    ['Verify OpenCalendar 2.1 persisted-state migration', [PHP_BINARY, 'tests/upgrade-2.1.php']],
    ['Verify upgrade ApplyChanges and restart contract', [PHP_BINARY, 'tests/upgrade-runtime-restart.php']],
    ['Run CalDAV provider tests', [PHP_BINARY, 'tests/caldav.php']],
    ['Run CalDAV HTTP integration tests', [$bash, 'tests/run-caldav-http.sh']]
];

foreach ($commands as [$label, $command]) {
    fwrite(STDOUT, PHP_EOL . '==> ' . $label . PHP_EOL);

    $escapedCommand = implode(' ', array_map(
        static fn (string $argument): string => escapeshellarg($argument),
        $command
    ));

    passthru('cd ' . escapeshellarg($root) . ' && ' . $escapedCommand, $exitCode);
    if ($exitCode !== 0) {
        fwrite(STDERR, PHP_EOL . 'Test step failed: ' . $label . PHP_EOL);
        exit($exitCode);
    }
}

fwrite(STDOUT, PHP_EOL . "All OpenCalendar test suites passed.\n");
