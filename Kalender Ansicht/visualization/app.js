'use strict';

const calendarVisualization = window.SYMC_VISUALIZATION && typeof window.SYMC_VISUALIZATION === 'object'
    ? window.SYMC_VISUALIZATION
    : {};
const calendarTranslations = calendarVisualization.translations && typeof calendarVisualization.translations === 'object'
    ? calendarVisualization.translations
    : {};
const calendarOptions = calendarVisualization.options && typeof calendarVisualization.options === 'object'
    ? calendarVisualization.options
    : {};
const calendarRuntime = calendarVisualization.runtime && typeof calendarVisualization.runtime === 'object'
    ? calendarVisualization.runtime
    : null;
const calendarIPSViewConfig = calendarVisualization.mode === 'ipsview' ? calendarRuntime : null;
const calendarIsAndroid = typeof navigator !== 'undefined'
    && (/Android/i.test(navigator.userAgent || '')
        || String(navigator.userAgentData?.platform || '').toLowerCase() === 'android');
const calendarCanImportIcsFile = calendarVisualization.mode !== 'ipsview' || !calendarIsAndroid;
const calendarAgendaColorBarWidth = Math.max(2, Math.min(16, Number(calendarOptions.agendaColorBarWidth) || 5));
const calendarCompactColorBarWidth = Math.max(2, Math.min(16, Number(calendarOptions.compactColorBarWidth) || 3));
const calendarViewStateStorageKey = Number(calendarOptions.instanceId) > 0
    ? `OpenCalendar.ViewState.${Number(calendarOptions.instanceId)}`
    : '';
const calendarViews = new Set(['agenda', 'list', 'threeDays', 'week', 'workWeek', 'month']);
const calendarViewLabels = {
    agenda: 'Agenda',
    list: 'List',
    threeDays: 'Days',
    week: 'Full week',
    workWeek: 'Work week',
    month: 'Month'
};
const swipeNavigationViews = new Set(['threeDays', 'week', 'workWeek', 'month']);
const swipeMinimumDistance = 60;
const swipeAxisRatio = 1.3;
const ipsViewStateRefreshIntervalMilliseconds = 15_000;
const visibleRangeRetryDelayMilliseconds = 300;
const visibleRangeRetryMaxAttempts = 40;
const calendarClientContractVersion = 2;
const providerAttachmentMaximumDownloadBytes = 3 * 1024 * 1024;
const localAttachmentMaximumUploadBytes = 2 * 1024 * 1024;
document.documentElement.style.setProperty('--agenda-color-bar-width', `${calendarAgendaColorBarWidth}px`);
document.documentElement.style.setProperty('--compact-color-bar-width', `${calendarCompactColorBarWidth}px`);

let calendarState = { events: [], calendars: [], settings: {} };
let activeView = 'agenda';
let cursorDate = startOfDay(new Date());
let initialized = false;
let selectedEvent = null;
let editScopeSourceDialog = null;
let pendingEventEdit = null;
let pendingSeriesEdit = null;
let recurrencePatternContext = null;
let eventDialogEditable = false;
let reminderDefaultResolvedForMove = false;
let deleteSourceDialog = null;
let visibleCalendarIds = null;
let pendingCalendarFilterIds = new Set();
let toastTimer = null;
let monthLayoutFrame = null;
let selectedDayEventsDate = null;
let swipeGesture = null;
let scrollDiagnosticsCleanup = null;
let pickerMousePosition = null;
let suppressSwipeClickUntil = 0;
let deferredCalendarState = null;
let calendarStateSignature = '';
let quickViewButtonsSignature = '';
let eventEditingActive = false;
let eventEditingRevision = 0;
let eventDialogLoadingMode = '';
let ipsViewStateRequestPending = false;
let ipsViewStateRefreshRequested = false;
let ipsViewStateRefreshTimer = null;
let pendingRangeRequestSignature = '';
let visibleRangeRetryTimer = null;
let visibleRangeRetryAttempts = 0;
let visibleRangeRetryForce = false;
let pendingCalendarInvalidation = false;
let importedIcsTimezone = '';
let eventStatusEdited = false;
let eventAvailabilityEdited = false;
let preservedAgendaScrollPosition = null;
let agendaScrollWorkflow = '';
let releaseAgendaScrollPositionAfterState = false;
let attachmentDetailsRevision = 0;
let pendingAttachmentDelete = null;
const monthEventData = new WeakMap();

const content = document.getElementById('calendar-content');
const periodTitle = document.getElementById('period-title');
const periodTitleWide = document.getElementById('period-title-wide');
const periodTitleCompact = document.getElementById('period-title-compact');
const eventDialog = document.getElementById('event-dialog');
const eventDetailsDialog = document.getElementById('event-details-dialog');
const eventAttachments = document.getElementById('details-attachments');
const eventAttachmentsLoadButton = document.getElementById('details-load-attachments');
const eventAttachmentsAddButton = document.getElementById('details-add-attachment');
const eventAttachmentsFileInput = document.getElementById('details-attachment-file');
const eventAttachmentsLocalNote = document.getElementById('details-local-attachment-note');
const eventAttachmentsProviderNote = document.getElementById('details-provider-attachment-note');
const eventAttachmentsStatus = document.getElementById('details-attachments-status');
const eventAttachmentsList = document.getElementById('details-attachments-list');
const attachmentDeleteConfirmDialog = document.getElementById('attachment-delete-confirm-dialog');
const attachmentDeleteConfirmButton = document.getElementById('attachment-delete-confirm-button');
const editScopeDialog = document.getElementById('edit-scope-dialog');
const editScopeConfirmButton = document.getElementById('edit-scope-confirm');
const deleteConfirmDialog = document.getElementById('delete-confirm-dialog');
const deleteConfirmButton = document.getElementById('delete-confirm-button');
const eventForm = document.getElementById('event-form');
const icsImportButton = document.getElementById('ics-import-button');
const icsImportButtonLabel = document.getElementById('ics-import-button-label');
const icsImportFile = document.getElementById('ics-import-file');
const eventCalendarInput = document.getElementById('event-calendar');
const eventCalendarPicker = document.getElementById('event-calendar-picker');
const eventCalendarTrigger = document.getElementById('event-calendar-trigger');
const eventCalendarValue = document.getElementById('event-calendar-value');
const eventCalendarOptions = document.getElementById('event-calendar-options');
const eventAnniversaryType = document.getElementById('event-anniversary-type');
const eventAnniversaryDateRow = document.getElementById('event-anniversary-date-row');
const eventAnniversaryDate = document.getElementById('event-anniversary-date');
const eventAnniversaryDateLabel = document.getElementById('event-anniversary-date-label');
const eventTask = document.getElementById('event-task');
const eventTaskCompleted = document.getElementById('event-task-completed');
const eventTaskCompletedRow = document.getElementById('event-task-completed-row');
const eventTaskRollForwardScope = document.getElementById('event-task-roll-forward');
const eventTaskRollForwardScopeRow = document.getElementById('event-task-roll-forward-row');
const eventMicrosoftTodoRecurrenceNote = document.getElementById('event-microsoft-todo-recurrence-note');
const eventStatusInput = document.getElementById('event-status');
const eventAvailabilityInput = document.getElementById('event-availability');
const eventRecurrenceRow = document.getElementById('event-recurrence-row');
const eventRecurrenceFrequency = document.getElementById('event-recurrence-frequency');
const eventRecurrenceOptions = document.getElementById('event-recurrence-options');
const eventRecurrenceInterval = document.getElementById('event-recurrence-interval');
const eventRecurrenceIntervalUnit = document.getElementById('event-recurrence-interval-unit');
const eventRecurrenceWeekdays = document.getElementById('event-recurrence-weekdays');
const eventRecurrenceEndMode = document.getElementById('event-recurrence-end-mode');
const eventRecurrenceCountRow = document.getElementById('event-recurrence-count-row');
const eventRecurrenceCount = document.getElementById('event-recurrence-count');
const eventRecurrenceUntilRow = document.getElementById('event-recurrence-until-row');
const eventRecurrenceUntil = document.getElementById('event-recurrence-until');
const eventReminderRow = document.getElementById('event-reminder-row');
const eventReminderMode = document.getElementById('event-reminder-mode');
const eventReminderCustomRow = document.getElementById('event-reminder-custom-row');
const eventReminderValue = document.getElementById('event-reminder-value');
const eventReminderUnit = document.getElementById('event-reminder-unit');
const eventReminderExtraList = document.getElementById('event-reminder-extra-list');
const eventReminderAddRow = document.getElementById('event-reminder-add-row');
const eventReminderAddButton = document.getElementById('event-reminder-add-button');
const dayEventsDialog = document.getElementById('day-events-dialog');
const viewSelectorDialog = document.getElementById('view-selector-dialog');
const viewSelectorButton = document.getElementById('view-selector-button');
const viewSelectorLabel = document.getElementById('view-selector-label');
const quickViewButtons = document.getElementById('quick-view-buttons');
const calendarFilterDialog = document.getElementById('calendar-filter-dialog');
const calendarFilterOptions = document.getElementById('calendar-filter-options');
const monthResizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
        if (activeView === 'month') scheduleMonthEventLayout();
    })
    : null;
monthResizeObserver?.observe(content);

applySymconColorScheme();

function calendarStateContentSignature(state) {
    if (!state || typeof state !== 'object') return '';
    try {
        return JSON.stringify({
            events: Array.isArray(state.events) ? state.events : [],
            calendars: Array.isArray(state.calendars) ? state.calendars : [],
            eventRange: state.eventRange && typeof state.eventRange === 'object' ? state.eventRange : null,
            settings: state.settings && typeof state.settings === 'object' ? state.settings : {}
        });
    } catch (error) {
        return '';
    }
}

function handleMessage(data) {
    let message = data;
    if (typeof message === 'string') {
        try { message = JSON.parse(message); } catch (error) { return; }
    }
    if (!message || typeof message !== 'object') return;
    if (message.type === 'invalidate') {
        pendingCalendarInvalidation = true;
        if (!shouldDeferCalendarState()) {
            pendingCalendarInvalidation = false;
            void ensureVisibleRangeLoaded(true);
        }
        return;
    }
    if (message.toast && typeof message.toast === 'object') {
        if (message.toast.level === 'error') {
            cancelPendingProviderEditor();
            if (agendaScrollWorkflow) {
                failAgendaScrollWorkflow();
            }
        }
        showToast(t(message.toast.message || ''), message.toast.level || 'success');
    }
    if (message.type === 'toast') {
        if (message.level === 'error') {
            cancelPendingProviderEditor();
            if (agendaScrollWorkflow) {
                failAgendaScrollWorkflow();
            }
        }
        showToast(t(message.message || ''), message.level || 'success');
        return;
    }
    if (message.type !== 'state' || !message.payload) return;
    const containsEditPayload = Boolean(message.payload.eventEdit && typeof message.payload.eventEdit === 'object')
        || Boolean(message.payload.seriesEdit && typeof message.payload.seriesEdit === 'object');
    const containsPendingEventEditPayload = Boolean(
        message.payload.eventEdit
        && pendingEventEdit
        && pendingEventEditMatches(message.payload.eventEdit)
    );
    const containsPendingSeriesEditPayload = Boolean(
        message.payload.seriesEdit
        && pendingSeriesEdit
        && Number(message.payload.seriesEdit.calendarInstanceId) === pendingSeriesEdit.calendarInstanceId
        && String(message.payload.seriesEdit.seriesId || '') === pendingSeriesEdit.seriesId
    );
    const containsPendingEditPayload = containsPendingEventEditPayload || containsPendingSeriesEditPayload;
    if (!calendarStateBelongsToThisClient(message.payload, containsPendingEditPayload)) return;
    const nextStateSignature = calendarStateContentSignature(message.payload);
    if (!containsEditPayload && nextStateSignature !== '' && nextStateSignature === calendarStateSignature) return;
    if (shouldDeferCalendarState() && !containsPendingEditPayload) {
        deferredCalendarState = message.payload;
        return;
    }
    applyCalendarState(message.payload);
}

function applyCalendarState(state) {
    const agendaScrollPosition = agendaScrollWorkflow
        ? preservedAgendaScrollPosition
        : (initialized ? captureAgendaScrollPosition() : null);
    const releasePreservedAgendaScrollPosition = Boolean(agendaScrollWorkflow)
        && releaseAgendaScrollPositionAfterState;
    const previousEvents = Array.isArray(calendarState.events) ? calendarState.events : [];
    const previousRangeSignature = visualizationRangeSignature(calendarState.eventRange);
    const incomingRange = state?.eventRange && typeof state.eventRange === 'object'
        ? state.eventRange
        : null;
    const incomingRangeSignature = visualizationRangeSignature(incomingRange);
    const incomingOffset = Math.max(0, Math.floor(Number(incomingRange?.offset) || 0));
    const appendRangePage = incomingOffset > 0
        && incomingRangeSignature !== ''
        && incomingRangeSignature === previousRangeSignature;

    calendarState = state;
    const eventEdit = calendarState.eventEdit && typeof calendarState.eventEdit === 'object'
        ? calendarState.eventEdit
        : null;
    const seriesEdit = calendarState.seriesEdit && typeof calendarState.seriesEdit === 'object'
        ? calendarState.seriesEdit
        : null;
    delete calendarState.eventEdit;
    delete calendarState.seriesEdit;
    const incomingEvents = Array.isArray(calendarState.events) ? calendarState.events : [];
    calendarState.events = appendRangePage
        ? mergeRangePageEvents(previousEvents, incomingEvents)
        : incomingEvents;
    calendarState.calendars = Array.isArray(calendarState.calendars) ? calendarState.calendars : [];
    calendarState.eventRange = incomingRange;
    calendarState.settings = calendarState.settings || {};
    const appliedRequestSignature = visualizationRangePageSignature(incomingRange, incomingOffset);
    if (appliedRequestSignature !== '' && appliedRequestSignature === pendingRangeRequestSignature) {
        pendingRangeRequestSignature = '';
    }
    calendarStateSignature = calendarStateContentSignature(calendarState);
    normalizeVisibleCalendarIds();
    applyTileFontScale();
    if (!initialized) {
        restoreClientViewState(calendarState.settings.defaultView || 'agenda');
        applyStaticTranslations();
        initialized = true;
    }
    if (clampCurrentCursorDate()) {
        persistClientViewState();
    }
    render();
    if (isNativeVisualization()) {
        void ensureVisibleRangeLoaded();
    }
    restoreAgendaScrollPosition(agendaScrollPosition);
    if (releasePreservedAgendaScrollPosition) {
        clearAgendaScrollWorkflow();
    }
    if (eventEdit && pendingEventEdit && pendingEventEditMatches(eventEdit)) {
        pendingEventEdit = null;
        openExistingEvent(eventEdit, 'occurrence');
    }
    if (seriesEdit && pendingSeriesEdit
        && Number(seriesEdit.calendarInstanceId) === pendingSeriesEdit.calendarInstanceId
        && String(seriesEdit.seriesId || '') === pendingSeriesEdit.seriesId) {
        const writeScope = pendingSeriesEdit.writeScope === 'following' ? 'following' : 'series';
        pendingSeriesEdit = null;
        openExistingEvent(seriesEdit, writeScope);
    }
}

function mergeRangePageEvents(previousEvents, incomingEvents) {
    const merged = [];
    const seen = new Set();
    [...previousEvents, ...incomingEvents].forEach(event => {
        const key = calendarEventRangeIdentity(event);
        if (key !== '' && seen.has(key)) return;
        if (key !== '') seen.add(key);
        merged.push(event);
    });
    return merged;
}

function calendarEventRangeIdentity(event) {
    if (!event || typeof event !== 'object') return '';
    return [
        Number(event.calendarInstanceId || 0),
        String(event.occurrenceId || event.eventReference || event.uid || ''),
        String(event.seriesId || ''),
        String(event.originalStart || ''),
        Number(event.startTimestamp || 0),
        Number(event.endTimestamp || 0),
        String(event.summary || '')
    ].join('|');
}

function pendingEventEditMatches(eventEdit) {
    if (!pendingEventEdit
        || Number(eventEdit?.calendarInstanceId || 0) !== pendingEventEdit.calendarInstanceId) {
        return false;
    }

    const returnedOccurrenceId = String(eventEdit?.occurrenceId || '');
    if (pendingEventEdit.occurrenceId !== ''
        && returnedOccurrenceId !== ''
        && returnedOccurrenceId === pendingEventEdit.occurrenceId) {
        return true;
    }

    const returnedEventReference = String(eventEdit?.eventReference || '');
    if (pendingEventEdit.eventReference !== ''
        && returnedEventReference !== ''
        && returnedEventReference === pendingEventEdit.eventReference) {
        return true;
    }

    const returnedUid = String(eventEdit?.uid || '');
    if (pendingEventEdit.uid !== ''
        && returnedUid !== ''
        && returnedUid === pendingEventEdit.uid
        && (pendingEventEdit.seriesId === ''
            || String(eventEdit?.seriesId || '') === pendingEventEdit.seriesId)) {
        return true;
    }

    return pendingEventEdit.seriesId !== ''
        && String(eventEdit?.seriesId || '') === pendingEventEdit.seriesId
        && recurringOriginalStartMatches(
            pendingEventEdit.originalStart,
            String(eventEdit?.originalStart || ''),
            Boolean(eventEdit?.allDay)
        );
}

function recurringOriginalStartMatches(left, right, allDay = false) {
    const expected = String(left || '').trim();
    const actual = String(right || '').trim();
    if (!expected || !actual) return false;
    if (expected === actual) return true;
    if (allDay || /^\d{4}-\d{2}-\d{2}$/.test(expected) || /^\d{4}-\d{2}-\d{2}$/.test(actual)) {
        return expected.slice(0, 10) === actual.slice(0, 10);
    }

    const expectedTimestamp = Date.parse(expected);
    const actualTimestamp = Date.parse(actual);
    return Number.isFinite(expectedTimestamp)
        && Number.isFinite(actualTimestamp)
        && expectedTimestamp === actualTimestamp;
}

function shouldDeferCalendarState() {
    return eventEditingActive
        || eventDialog.open
        || (releaseAgendaScrollPositionAfterState
            && (eventDetailsDialog.open || attachmentDeleteConfirmDialog.open
                || editScopeDialog.open || deleteConfirmDialog.open));
}

function applyDeferredCalendarState() {
    if (shouldDeferCalendarState()) return;
    if (deferredCalendarState) {
        const state = deferredCalendarState;
        deferredCalendarState = null;
        applyCalendarState(state);
    }
    if (pendingCalendarInvalidation) {
        pendingCalendarInvalidation = false;
        void ensureVisibleRangeLoaded(true);
    }
}

function beginEventEditing() {
    eventEditingActive = true;
    eventEditingRevision += 1;
}

function endEventEditing() {
    if (!eventEditingActive) return;
    eventEditingActive = false;
    eventEditingRevision += 1;
}

function setEventDialogLoading(mode = '') {
    eventDialogLoadingMode = mode;
    const loading = mode !== '';
    eventDialog.toggleAttribute('aria-busy', loading);
    if (loading) {
        eventRecurrenceRow.classList.add('hidden');
        eventRecurrenceOptions.classList.add('hidden');
        eventReminderRow.classList.add('hidden');
        eventReminderCustomRow.classList.add('hidden');
        eventReminderExtraList.classList.add('hidden');
        eventReminderAddRow.classList.add('hidden');
        document.getElementById('save-button').classList.add('hidden');
        document.getElementById('delete-button').classList.add('hidden');
        return;
    }

    eventReminderRow.classList.remove('hidden');
}

function eventDialogHostViewport() {
    try {
        if (window.parent === window || !window.frameElement) return null;
        const hostWindow = window.parent;
        const hostViewport = hostWindow.visualViewport || hostWindow;
        const viewportLeft = Number(hostViewport.offsetLeft || 0);
        const viewportTop = Number(hostViewport.offsetTop || 0);
        const viewportWidth = Number(hostViewport.width || hostWindow.innerWidth);
        const viewportHeight = Number(hostViewport.height || hostWindow.innerHeight);
        const frameBounds = window.frameElement.getBoundingClientRect();
        const horizontalScale = frameBounds.width / window.innerWidth;
        const verticalScale = frameBounds.height / window.innerHeight;
        if (!Number.isFinite(viewportWidth)
            || !Number.isFinite(viewportHeight)
            || !Number.isFinite(horizontalScale)
            || !Number.isFinite(verticalScale)
            || horizontalScale <= 0
            || verticalScale <= 0) {
            return null;
        }

        const viewportRight = viewportLeft + viewportWidth;
        const viewportBottom = viewportTop + viewportHeight;
        const visibleLeft = Math.max(viewportLeft, frameBounds.left);
        const visibleTop = Math.max(viewportTop, frameBounds.top);
        const visibleRight = Math.min(viewportRight, frameBounds.right);
        const visibleBottom = Math.min(viewportBottom, frameBounds.bottom);
        if (visibleRight <= visibleLeft || visibleBottom <= visibleTop) return null;

        return {
            left: (visibleLeft - frameBounds.left) / horizontalScale,
            top: (visibleTop - frameBounds.top) / verticalScale,
            right: window.innerWidth - ((visibleRight - frameBounds.left) / horizontalScale),
            bottom: window.innerHeight - ((visibleBottom - frameBounds.top) / verticalScale)
        };
    } catch (_) {
        // Standalone mode and cross-origin hosts use the CSS viewport fallback.
        return null;
    }
}

function updateEventDialogViewportBounds() {
    const hostViewport = eventDialogHostViewport();
    if (!hostViewport) {
        eventDialog.style.removeProperty('--event-dialog-visible-left');
        eventDialog.style.removeProperty('--event-dialog-visible-top');
        eventDialog.style.removeProperty('--event-dialog-visible-right');
        eventDialog.style.removeProperty('--event-dialog-visible-bottom');
        return;
    }

    const titleClearance = Number.parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--tile-title-clearance')) || 0;
    const edge = window.innerWidth <= 560 ? 8 : 12;
    const left = Math.max(edge, hostViewport.left + edge);
    const top = Math.max(titleClearance + edge, hostViewport.top + edge);
    const right = Math.max(edge, hostViewport.right + edge);
    const bottom = Math.max(edge, hostViewport.bottom + edge);
    eventDialog.style.setProperty('--event-dialog-visible-left', `${left}px`);
    eventDialog.style.setProperty('--event-dialog-visible-top', `${top}px`);
    eventDialog.style.setProperty('--event-dialog-visible-right', `${right}px`);
    eventDialog.style.setProperty('--event-dialog-visible-bottom', `${bottom}px`);
}

function showEventDialog() {
    eventDialog.querySelector('.event-save-error')?.remove();
    if (!eventEditingActive) beginEventEditing();
    updateEventDialogViewportBounds();
    if (!eventDialog.open) eventDialog.showModal();
    requestAnimationFrame(updateEventDialogViewportBounds);
}

function deferEventDialogSetup(callback) {
    const editingRevision = eventEditingRevision;
    const run = () => window.setTimeout(() => {
        if (!eventDialog.open || !eventEditingActive || editingRevision !== eventEditingRevision) return;
        callback();
    }, 0);
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(run);
    } else {
        run();
    }
}

function cancelPendingProviderEditor() {
    pendingEventEdit = null;
    pendingSeriesEdit = null;
    if (eventDialogLoadingMode !== 'provider') return;
    setEventDialogLoading();
    if (eventDialog.open) eventDialog.close();
}

function beginAgendaScrollWorkflow(workflow) {
    if (!agendaScrollWorkflow) {
        preservedAgendaScrollPosition = captureAgendaScrollPosition();
    }
    agendaScrollWorkflow = workflow;
    releaseAgendaScrollPositionAfterState = false;
}

function releaseAgendaScrollWorkflowAfterState() {
    if (!agendaScrollWorkflow) return;
    releaseAgendaScrollPositionAfterState = true;
}

function cancelAgendaScrollWorkflowRelease() {
    releaseAgendaScrollPositionAfterState = false;
}

function failAgendaScrollWorkflow() {
    cancelAgendaScrollWorkflowRelease();
    if (!eventDialog.open && !eventDetailsDialog.open && !attachmentDeleteConfirmDialog.open
        && !editScopeDialog.open && !deleteConfirmDialog.open) {
        clearAgendaScrollWorkflow(true);
    }
}

function clearAgendaScrollWorkflow(restore = false) {
    const position = preservedAgendaScrollPosition;
    preservedAgendaScrollPosition = null;
    agendaScrollWorkflow = '';
    releaseAgendaScrollPositionAfterState = false;
    if (restore) restoreAgendaScrollPosition(position);
}

function captureAgendaScrollPosition() {
    if (activeView !== 'agenda' || content.scrollTop <= 0) return null;

    const viewport = content.getBoundingClientRect();
    const eventAnchor = firstVisibleAgendaElement('.event-card[data-agenda-anchor]', viewport);
    const dayAnchor = firstVisibleAgendaElement('.agenda-day[data-agenda-date]', viewport);

    return {
        cursorDate: dayKey(cursorDate),
        scrollTop: content.scrollTop,
        eventKey: eventAnchor?.dataset.agendaAnchor || '',
        eventOffset: eventAnchor ? eventAnchor.getBoundingClientRect().top - viewport.top : 0,
        dayKey: dayAnchor?.dataset.agendaDate || '',
        dayOffset: dayAnchor ? dayAnchor.getBoundingClientRect().top - viewport.top : 0
    };
}

function firstVisibleAgendaElement(selector, viewport) {
    const elements = Array.from(content.querySelectorAll(selector));
    return elements.find(entry => {
        const rect = entry.getBoundingClientRect();
        return rect.bottom > viewport.top && rect.top < viewport.bottom;
    }) || elements.find(entry => entry.getBoundingClientRect().top >= viewport.top) || null;
}

function restoreAgendaScrollPosition(position) {
    if (!position || activeView !== 'agenda' || position.cursorDate !== dayKey(cursorDate)) return;

    const restore = () => {
        if (activeView !== 'agenda' || position.cursorDate !== dayKey(cursorDate)) return;

        let anchor = null;
        let expectedOffset = 0;
        if (position.eventKey) {
            anchor = Array.from(content.querySelectorAll('.event-card[data-agenda-anchor]'))
                .find(entry => entry.dataset.agendaAnchor === position.eventKey) || null;
            expectedOffset = position.eventOffset;
        }
        if (!anchor && position.dayKey) {
            anchor = Array.from(content.querySelectorAll('.agenda-day[data-agenda-date]'))
                .find(entry => entry.dataset.agendaDate === position.dayKey) || null;
            expectedOffset = position.dayOffset;
        }

        if (anchor) {
            const currentOffset = anchor.getBoundingClientRect().top - content.getBoundingClientRect().top;
            content.scrollTop += currentOffset - expectedOffset;
            return;
        }

        content.scrollTop = Math.min(
            position.scrollTop,
            Math.max(0, content.scrollHeight - content.clientHeight)
        );
    };

    restore();
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
            restore();
            requestAnimationFrame(restore);
        });
    }
    if (typeof setTimeout === 'function') {
        setTimeout(restore, 80);
        setTimeout(restore, 180);
    }
}

function restorePreservedAgendaScrollPosition() {
    if (!agendaScrollWorkflow || !preservedAgendaScrollPosition) return;
    restoreAgendaScrollPosition(preservedAgendaScrollPosition);
}

function applyTileFontScale() {
    if (calendarVisualization.mode === 'ipsview') return;
    const scale = Math.max(50, Math.min(200, Number(calendarState.settings.tileFontScale) || 100));
    document.documentElement.style.fontSize = `${scale}%`;
}

function render() {
    updateToolbar();
    content.replaceChildren();
    if (calendarState.calendars.length === 0) {
        renderEmpty('No calendars selected', 'Select at least one calendar in the instance configuration.');
    } else if (visibleCalendarCount() === 0) {
        renderEmpty('No calendars visible', 'Select one or more calendars in the calendar filter.');
    } else if (activeView === 'month') {
        renderMonth();
    } else if (activeView === 'week' || activeView === 'workWeek') {
        renderWeek(activeView === 'workWeek');
    } else if (activeView === 'threeDays') {
        renderThreeDays();
    } else if (activeView === 'list') {
        renderList();
    } else {
        renderAgenda();
    }
    const actionBridgeAvailable = hasActionBridge();
    const hasWritableCalendar = actionBridgeAvailable
        && calendarState.calendars.some(calendar => calendar.canWrite);
    const addButton = document.getElementById('add-button');
    const showAddButton = actionBridgeAvailable
        && listControlsVisible()
        && ['agenda', 'list'].includes(activeView);
    addButton.classList.toggle('visible', showAddButton);
    addButton.disabled = !hasWritableCalendar;
    addButton.setAttribute('aria-disabled', String(!hasWritableCalendar));
    const addButtonText = hasWritableCalendar ? 'Create event' : 'No writable calendar available';
    addButton.title = t(addButtonText);
    addButton.setAttribute('aria-label', t(addButtonText));
    updateCalendarFilterButton();
    if (activeView === 'month') scheduleMonthEventLayout();
    updateSwipeNavigationMode();
    void ensureVisibleRangeLoaded();
}

function listControlsVisible() {
    return activeView !== 'list' || calendarState.settings.showListControls !== false;
}

function updateViewSelectorOptions() {
    document.querySelectorAll('.view-selector-option').forEach(button => {
        const view = button.dataset.view;
        const selected = view === activeView;
        const label = t(calendarViewLabels[view] || view);
        const period = formatViewPeriod(view);
        const labelElement = button.querySelector('.view-selector-option-label');
        const periodElement = button.querySelector('.view-selector-option-period');
        button.classList.toggle('active', selected);
        button.setAttribute('aria-checked', String(selected));
        button.setAttribute('aria-label', `${label}, ${period}`);
        if (labelElement) labelElement.textContent = label;
        if (periodElement) periodElement.textContent = period;
    });
}

function openViewSelector() {
    updateViewSelectorOptions();
    if (!viewSelectorDialog.open) {
        viewSelectorButton.setAttribute('aria-expanded', 'true');
        viewSelectorDialog.showModal();
    }
}

function configuredQuickViewButtons() {
    const entries = Array.isArray(calendarState.settings.quickViewButtons)
        ? calendarState.settings.quickViewButtons
        : [];
    const usedViews = new Set();
    return entries.filter(entry => {
        if (!entry || !calendarViews.has(entry.view) || usedViews.has(entry.view)
            || typeof entry.label !== 'string' || !/^[A-Za-zÄÖÜäöü]$/u.test(entry.label)) return false;
        usedViews.add(entry.view);
        return true;
    });
}

function updateQuickViewButtons() {
    const entries = configuredQuickViewButtons();
    const signature = JSON.stringify(entries);
    if (signature !== quickViewButtonsSignature) {
        quickViewButtons.textContent = '';
        entries.forEach(entry => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'icon-button quick-view-button';
            button.dataset.view = entry.view;
            button.textContent = entry.label;
            button.addEventListener('click', () => selectCalendarView(button.dataset.view));
            quickViewButtons.appendChild(button);
        });
        quickViewButtonsSignature = signature;
    }
    quickViewButtons.classList.toggle('hidden', entries.length === 0);
    quickViewButtons.parentElement.classList.toggle('has-quick-views', entries.length > 0);
    quickViewButtons.setAttribute('aria-label', t('Quick views'));
    Array.from(quickViewButtons.children).forEach(button => {
        const view = button.dataset.view;
        const label = t(calendarViewLabels[view] || view);
        button.title = label;
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', String(view === activeView));
        button.classList.toggle('active', view === activeView);
    });
}

function selectCalendarView(view, closeDialog = false) {
    if (!calendarViews.has(view)) return;
    activeView = view;
    clampCurrentCursorDate();
    persistClientViewState();
    if (closeDialog) viewSelectorDialog.close();
    render();
}

function configureFullscreenButton() {
    const button = document.getElementById('fullscreen-button');
    const instanceId = Number(calendarOptions.instanceId);
    const nativeAvailable = isNativeVisualization()
        && Number.isInteger(instanceId)
        && instanceId >= 10000
        && instanceId <= 59999
        && typeof window.openObject === 'function';
    const ipsViewAvailable = calendarVisualization.mode === 'ipsview'
        && document.fullscreenEnabled !== false
        && typeof document.documentElement.requestFullscreen === 'function'
        && typeof document.exitFullscreen === 'function';
    const available = calendarOptions.enableHtmlFullscreen === true
        && (nativeAvailable || ipsViewAvailable);
    button.classList.toggle('hidden', !available);
    if (!available) return;

    const updateLabel = () => {
        const label = t(ipsViewAvailable && document.fullscreenElement ? 'Exit fullscreen' : 'Open fullscreen');
        button.title = label;
        button.setAttribute('aria-label', label);
    };
    updateLabel();
    if (nativeAvailable) {
        button.addEventListener('click', () => window.openObject(instanceId));
        return;
    }

    document.addEventListener('fullscreenchange', updateLabel);
    button.addEventListener('click', async () => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await document.documentElement.requestFullscreen();
            }
        } catch {
            showToast(t('Fullscreen could not be opened.'), 'error');
        }
    });
}

function updateToolbar() {
    const showControls = listControlsVisible();
    document.getElementById('previous-button').parentElement.classList.toggle('hidden', !showControls);
    document.getElementById('refresh-button').classList.toggle('hidden', !showControls);
    const activeViewLabel = t(calendarViewLabels[activeView] || activeView);
    viewSelectorLabel.textContent = activeViewLabel;
    viewSelectorButton.title = `${t('View')}: ${activeViewLabel}`;
    viewSelectorButton.setAttribute('aria-label', `${t('View')}: ${activeViewLabel}`);
    updateQuickViewButtons();
    updateViewSelectorOptions();
    [
        ['previous-button', 'Previous'],
        ['today-button', 'Today'],
        ['next-button', 'Next'],
        ['refresh-button', 'Refresh'],
        ['calendar-filter-button', 'Filter calendars']
    ].forEach(([id, text]) => {
        const button = document.getElementById(id);
        button.title = t(text);
        button.setAttribute('aria-label', t(text));
    });

    let wideTitle;
    let compactTitle;
    if (activeView === 'month') {
        const monthCount = viewPeriod('month');
        const start = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
        const end = new Date(start.getFullYear(), start.getMonth() + monthCount - 1, 1);
        wideTitle = monthCount === 1
            ? formatMonth(start)
            : `${formatMonth(start)} – ${formatMonth(end)}`;
        compactTitle = monthCount === 1
            ? formatCompactMonth(start)
            : `${formatCompactMonth(start)}–${formatCompactMonth(end)}`;
    } else if (activeView === 'week' || activeView === 'workWeek') {
        const days = weekViewDays(activeView === 'workWeek');
        const start = days[0] || startOfWeek(cursorDate);
        const end = days[days.length - 1] || start;
        const calendarWeek = calendarState.settings.showWeekCalendarWeek !== false
            ? `${formatCalendarWeekLabel(days)} · `
            : '';
        wideTitle = calendarWeek + formatRange(start, end);
        compactTitle = calendarWeek + formatCompactRange(start, end);
    } else if (activeView === 'threeDays') {
        const days = getVisibleDays(cursorDate, viewPeriod('threeDays'));
        const calendarWeek = calendarState.settings.showThreeDaysCalendarWeek === true
            ? `${formatCalendarWeekLabel(days)} · `
            : '';
        wideTitle = calendarWeek + formatRange(days[0], days[days.length - 1]);
        compactTitle = calendarWeek + formatCompactRange(days[0], days[days.length - 1]);
    } else {
        const days = viewPeriod(activeView === 'list' ? 'list' : 'agenda');
        const end = addDays(cursorDate, days - 1);
        wideTitle = formatRange(cursorDate, end);
        compactTitle = formatCompactRange(cursorDate, end);
    }
    periodTitleWide.textContent = wideTitle;
    periodTitleCompact.textContent = compactTitle;
    periodTitle.title = wideTitle;
}

function renderAgenda() {
    const rangeStart = startOfDay(cursorDate);
    const rangeEnd = addDays(rangeStart, viewPeriod('agenda'));
    const events = visibleCalendarEvents().filter(event => eventOverlaps(event, rangeStart, rangeEnd));
    const groups = new Map();
    dailyViewEntries(events, rangeStart, rangeEnd).forEach(entry => {
        const key = dayKey(entry.date);
        if (!groups.has(key)) groups.set(key, { date: startOfDay(entry.date), events: [] });
        groups.get(key).events.push(entry.event);
    });
    if (groups.size === 0) {
        renderEmpty('No events', 'There are no events in this period.');
        return;
    }
    let previousCalendarWeek = null;
    groups.forEach(group => {
        if (calendarState.settings.showAgendaCalendarWeek === true) {
            const calendarWeek = isoWeekKey(group.date);
            if (calendarWeek !== previousCalendarWeek) {
                const separator = element('div', 'agenda-week-separator');
                separator.textContent = formatCalendarWeekLabel([group.date]);
                content.appendChild(separator);
                previousCalendarWeek = calendarWeek;
            }
        }
        const section = element('section', 'agenda-day');
        section.dataset.agendaDate = dayKey(group.date);
        const heading = element('div', 'agenda-date');
        const strong = document.createElement('strong');
        strong.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(group.date);
        const fullDate = document.createElement('span');
        fullDate.textContent = formatDayHeading(
            group.date,
            { day: '2-digit', month: 'long' },
            calendarState.settings.showAgendaDayOfYear !== false,
            group.events.length,
            calendarState.settings.showAgendaEventCount !== false
        );
        heading.append(strong, fullDate);
        const dayEnd = addDays(group.date, 1);
        const dayEvents = events.filter(event => eventOverlaps(event, group.date, dayEnd));
        heading.classList.add('agenda-date-overview-enabled');
        heading.tabIndex = 0;
        heading.setAttribute('role', 'button');
        heading.setAttribute('aria-label', `${formatDayEventsTitle(group.date)} · ${t('Day events')}`);
        heading.style.cursor = 'pointer';
        heading.addEventListener('click', () => openDayEvents(group.date, dayEvents));
        heading.addEventListener('keydown', key => {
            if (!['Enter', ' '].includes(key.key)) return;
            key.preventDefault();
            openDayEvents(group.date, dayEvents);
        });
        section.appendChild(heading);
        group.events.forEach(event => section.appendChild(createAgendaEvent(event, group.date)));
        content.appendChild(section);
    });
}

function agendaEventAnchorKey(event) {
    const calendarInstanceId = String(Number(event?.calendarInstanceId || 0));
    const occurrenceId = String(event?.occurrenceId || '').trim();
    const eventReference = String(event?.eventReference || '').trim();
    if (occurrenceId) return `${calendarInstanceId}|occurrence:${occurrenceId}`;
    if (eventReference) return `${calendarInstanceId}|reference:${eventReference}`;

    const resourceUrl = String(event?.resourceUrl || '').trim();
    const uid = String(event?.uid || '').trim();
    const originalStart = String(event?.originalStart || '').trim();
    const start = originalStart || String(event?.startTimestamp || event?.start || '').trim();
    const summary = String(event?.summary || '').trim();
    const identity = resourceUrl
        ? `resource:${resourceUrl}`
        : (uid ? `uid:${uid}` : `fallback:${summary}`);

    return `${calendarInstanceId}|${identity}|${start}`;
}

function createAgendaEvent(event, day) {
    const card = element('button', 'event-card');
    card.type = 'button';
    card.dataset.agendaAnchor = agendaEventAnchorKey(event);
    card.addEventListener('click', () => openEventDetails(event));
    const color = element('span', 'event-color');
    color.style.background = safeColor(event.calendarColor);
    markCalendarEntry(card, event);
    const time = element('span', 'event-time');
    time.textContent = event.allDay ? t('All day') : eventDayTimes(event, day).join('\n');
    time.style.whiteSpace = 'pre-line';
    const main = element('span', 'event-main');
    const title = element('span', 'event-title');
    title.textContent = eventDisplaySummary(event) || t('Untitled event');
    main.appendChild(title);
    const metaParts = [];
    if (calendarState.settings.showCalendarName) metaParts.push(event.calendarName || '');
    if (calendarState.settings.showAnniversaryType !== false) metaParts.push(annualEventLabel(event));
    if (calendarState.settings.showLocation && event.location) metaParts.push('⌖ ' + event.location);
    if (metaParts.length) {
        const meta = element('span', 'event-meta');
        meta.textContent = metaParts.filter(Boolean).join(' · ');
        main.appendChild(meta);
    }
    if (calendarState.settings.showDescription && event.description) {
        const description = element('span', 'event-description');
        description.textContent = event.description;
        main.appendChild(description);
    }
    card.append(color, time, main);
    return card;
}

function renderList() {
    const rangeStart = startOfDay(cursorDate);
    const rangeEnd = addDays(rangeStart, viewPeriod('list'));
    const events = visibleCalendarEvents().filter(event => eventOverlaps(event, rangeStart, rangeEnd));
    const entries = dailyViewEntries(events, rangeStart, rangeEnd);
    if (entries.length === 0) {
        renderEmpty('No events', 'There are no events in this period.');
        return;
    }

    const columns = listColumns();
    const wrapper = element('div', 'list-view');
    const table = document.createElement('table');
    table.className = 'list-table';
    const head = document.createElement('thead');
    const headerRow = document.createElement('tr');
    const colorHeader = document.createElement('th');
    colorHeader.className = 'list-color-column';
    colorHeader.setAttribute('aria-hidden', 'true');
    headerRow.appendChild(colorHeader);
    columns.forEach(column => {
        const header = document.createElement('th');
        header.scope = 'col';
        header.textContent = t(column.label);
        headerRow.appendChild(header);
    });
    head.appendChild(headerRow);
    table.appendChild(head);

    const body = document.createElement('tbody');
    entries.forEach(entry => {
        const event = entry.event;
        const row = document.createElement('tr');
        row.className = 'list-row';
        row.tabIndex = 0;
        row.addEventListener('click', () => openEventDetails(event));
        row.addEventListener('keydown', key => { if (key.key === 'Enter') openEventDetails(event); });

        const color = document.createElement('td');
        color.className = 'list-color-column';
        color.style.setProperty('--event-color', safeColor(event.calendarColor));
        markCalendarEntry(row, event);
        color.setAttribute('aria-hidden', 'true');
        row.appendChild(color);

        columns.forEach(column => {
            const cell = document.createElement('td');
            cell.className = `list-cell list-cell-${column.key}`;
            cell.textContent = column.value(event, entry.date);
            row.appendChild(cell);
        });
        body.appendChild(row);
    });
    table.appendChild(body);
    wrapper.appendChild(table);
    content.appendChild(wrapper);
}

function listColumns() {
    const columns = [];
    if (calendarState.settings.showListCalendarWeek === true) {
        columns.push({
            key: 'calendar-week',
            label: 'CW',
            value: (event, displayDate) => String(isoWeekNumber(displayDate || eventStart(event)))
        });
    }
    if (calendarState.settings.showListDate !== false) {
        columns.push({
            key: 'date',
            label: 'Date',
            value: (event, displayDate) => new Intl.DateTimeFormat(
                undefined,
                { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }
            ).format(displayDate || eventStart(event))
        });
    }
    if (calendarState.settings.showListDayOfYear === true) {
        columns.push({
            key: 'day-of-year',
            label: 'Day',
            value: (event, displayDate) => {
                const date = displayDate || eventStart(event);
                return `${dayOfYear(date)}/${daysInYear(date)}`;
            }
        });
    }
    if (calendarState.settings.showListStart !== false) {
        columns.push({
            key: 'start',
            label: 'Start',
            value: (event, displayDate) => event.allDay ? t('All day') : eventDayTimes(event, displayDate)[0]
        });
    }
    if (calendarState.settings.showListEnd !== false) {
        columns.push({
            key: 'end',
            label: 'End',
            value: (event, displayDate) => event.allDay ? '' : eventDayTimes(event, displayDate)[1]
        });
    }
    if (calendarState.settings.showListTitle !== false) {
        columns.push({
            key: 'title',
            label: 'Title',
            value: event => eventDisplaySummary(event) || t('Untitled event')
        });
    }
    if (calendarState.settings.showListAnniversaryType !== false) {
        columns.push({
            key: 'occasion',
            label: 'Occasion',
            value: event => annualEventLabel(event)
        });
    }
    if (calendarState.settings.showListCalendarName !== false) {
        columns.push({
            key: 'calendar',
            label: 'Calendar',
            value: event => event.calendarName || ''
        });
    }
    if (calendarState.settings.showListLocation === true) {
        columns.push({
            key: 'location',
            label: 'Location',
            value: event => event.location || ''
        });
    }
    if (calendarState.settings.showListDescription === true) {
        columns.push({
            key: 'description',
            label: 'Description',
            value: event => event.description || ''
        });
    }
    return columns;
}

function weekViewDays(workWeek = false) {
    const weekStart = startOfWeek(cursorDate);
    const periodDays = viewPeriod(workWeek ? 'workWeek' : 'week') * 7;
    const days = Array.from({ length: periodDays }, (_, index) => addDays(weekStart, index));
    return workWeek ? days.filter(day => !isWeekend(day)) : days;
}

function emphasizeCurrentDaySurface(target, baseSurface = 'var(--cal-surface)', outlined = false) {
    target.style.background = `color-mix(in srgb, var(--cal-accent) 14%, ${baseSurface})`;
    if (outlined) {
        target.style.borderColor = 'var(--cal-accent)';
        target.style.boxShadow = 'inset 0 0 0 2px var(--cal-accent)';
    }
}

function emphasizeCurrentDayHeading(heading) {
    heading.style.color = 'var(--cal-accent)';
    heading.style.borderBottomColor = 'var(--cal-accent)';
    heading.style.fontWeight = '750';
}

function emphasizeCurrentDayTimelineSection(target, heading = false) {
    emphasizeCurrentDaySurface(target);
    target.style.boxShadow = heading
        ? 'inset 0 3px 0 var(--cal-accent), inset 2px 0 0 color-mix(in srgb, var(--cal-accent) 70%, transparent), inset -2px 0 0 color-mix(in srgb, var(--cal-accent) 70%, transparent)'
        : 'inset 2px 0 0 color-mix(in srgb, var(--cal-accent) 70%, transparent), inset -2px 0 0 color-mix(in srgb, var(--cal-accent) 70%, transparent)';
    if (heading) emphasizeCurrentDayHeading(target);
}

function emphasizeCurrentMonthDay(cell, number) {
    emphasizeCurrentDaySurface(cell, 'var(--cal-card)', true);
    cell.style.boxShadow = 'inset 0 0 0 3px var(--cal-accent)';
    number.style.display = 'inline-grid';
    number.style.minWidth = '1.85em';
    number.style.height = '1.85em';
    number.style.marginLeft = 'auto';
    number.style.placeItems = 'center';
    number.style.borderRadius = '999px';
    number.style.background = 'var(--cal-accent)';
    number.style.color = 'var(--cal-accent-contrast)';
    number.style.fontWeight = '750';
}

function renderWeek(workWeek = false) {
    const days = weekViewDays(workWeek);
    const columnsPerWeek = workWeek ? 5 : 7;
    const grid = renderDayColumns(
        days,
        'week-grid' + (workWeek ? ' hide-weekends work-week-grid' : ''),
        calendarState.settings.showWeekDayOfYear !== false,
        calendarState.settings.showWeekEventCount !== false
    );
    grid.style.gridTemplateColumns = `repeat(${columnsPerWeek}, minmax(120px, 1fr))`;
    grid.style.minWidth = `${columnsPerWeek * 120}px`;
    grid.style.rowGap = '12px';
}

function renderThreeDays() {
    const days = getVisibleDays(cursorDate, viewPeriod('threeDays'));
    if (days.length === 1) {
        renderSingleDayTimeline(days[0]);
        return;
    }

    renderMultiDayTimeline(
        days,
        calendarState.settings.showThreeDaysDayOfYear !== false,
        calendarState.settings.showThreeDaysEventCount !== false
    );
}

function renderMultiDayTimeline(days, showDayOfYear, showEventCount) {
    const rangeStart = startOfDay(days[0]);
    const rangeEnd = addDays(startOfDay(days[days.length - 1]), 1);
    const eventsByDay = visibleCalendarEventsByDay(rangeStart, rangeEnd);
    const dayData = days.map(day => {
        const dayStart = startOfDay(day);
        const dayEnd = addDays(dayStart, 1);
        const events = eventsForIndexedDay(eventsByDay, dayStart);
        const timedEvents = events.filter(event => !event.allDay);
        return {
            day,
            dayStart,
            dayEnd,
            events,
            allDayEvents: events.filter(event => event.allDay),
            timedEntries: createTimelineEntries(dayStart, dayEnd, timedEvents)
        };
    });
    const allTimedEntries = dayData.flatMap(entry => entry.timedEntries.map(timedEntry => ({
        ...timedEntry,
        dayStartTimestamp: entry.dayStart.getTime()
    })));
    const grid = element('div', 'multi-day-timeline-grid');
    grid.style.setProperty('--multi-day-columns', String(days.length));

    const corner = element('div', 'multi-day-timeline-corner');
    corner.style.gridColumn = '1';
    corner.style.gridRow = '1';
    grid.appendChild(corner);

    dayData.forEach((entry, index) => {
        const currentDay = isToday(entry.day);
        const heading = element('div', 'week-heading multi-day-heading' + (currentDay ? ' today' : ''));
        heading.style.gridColumn = String(index + 2);
        heading.style.gridRow = '1';
        if (currentDay) emphasizeCurrentDayTimelineSection(heading, true);
        heading.textContent = formatDayHeading(
            entry.day,
            { weekday: 'short', day: '2-digit', month: '2-digit' },
            showDayOfYear,
            entry.events.length,
            showEventCount
        );
        bindDayOverview(heading, entry.day, entry.events);
        grid.appendChild(heading);
    });

    const hasAllDayEvents = dayData.some(entry => entry.allDayEvents.length > 0);
    let timelineRow = 2;
    if (hasAllDayEvents) {
        const allDayLabel = element('div', 'multi-day-all-day-label');
        allDayLabel.style.gridColumn = '1';
        allDayLabel.style.gridRow = '2';
        allDayLabel.textContent = t('All day');
        grid.appendChild(allDayLabel);

        dayData.forEach((entry, index) => {
            const currentDay = isToday(entry.day);
            const allDayCell = element('div', 'multi-day-all-day-cell' + (currentDay ? ' today' : ''));
            allDayCell.style.gridColumn = String(index + 2);
            allDayCell.style.gridRow = '2';
            if (currentDay) emphasizeCurrentDayTimelineSection(allDayCell);
            entry.allDayEvents.forEach(event => allDayCell.appendChild(createWeekEventElement(event)));
            bindDayOverview(allDayCell, entry.day, entry.events);
            grid.appendChild(allDayCell);
        });
        timelineRow = 3;
    }

    if (allTimedEntries.length > 0) {
        const range = timelineMinuteRange(allTimedEntries);
        const timescale = element('div', 'multi-day-timescale');
        timescale.style.gridColumn = '1';
        timescale.style.gridRow = String(timelineRow);
        timescale.style.height = `${range.height}px`;
        appendTimelineHourLabels(timescale, dayData[0].dayStart, range);
        grid.appendChild(timescale);

        dayData.forEach((entry, index) => {
            const currentDay = isToday(entry.day);
            const canvas = element('div', 'multi-day-timeline-canvas' + (currentDay ? ' today' : ''));
            canvas.style.gridColumn = String(index + 2);
            canvas.style.gridRow = String(timelineRow);
            if (currentDay) emphasizeCurrentDayTimelineSection(canvas);
            canvas.style.height = `${range.height}px`;
            appendTimelineHourLines(canvas, range);
            appendTimelineEvents(canvas, entry.dayStart, entry.timedEntries, range);
            bindDayOverview(canvas, entry.day, entry.events);
            grid.appendChild(canvas);
        });
    } else {
        grid.classList.add('empty-timeline');
        grid.style.gridTemplateRows = hasAllDayEvents
            ? 'auto auto minmax(120px, 1fr)'
            : 'auto minmax(120px, 1fr)';

        const timescale = element('div', 'multi-day-timescale');
        timescale.style.gridColumn = '1';
        timescale.style.gridRow = String(timelineRow);
        grid.appendChild(timescale);

        dayData.forEach((entry, index) => {
            const currentDay = isToday(entry.day);
            const canvas = element('div', 'multi-day-timeline-canvas' + (currentDay ? ' today' : ''));
            canvas.style.gridColumn = String(index + 2);
            canvas.style.gridRow = String(timelineRow);
            if (currentDay) emphasizeCurrentDayTimelineSection(canvas);
            bindDayOverview(canvas, entry.day, entry.events);
            grid.appendChild(canvas);
        });
    }

    content.appendChild(grid);
}

function renderSingleDayTimeline(day) {
    const dayStart = startOfDay(day);
    const dayEnd = addDays(dayStart, 1);
    const eventsByDay = visibleCalendarEventsByDay(dayStart, dayEnd);
    const events = eventsForIndexedDay(eventsByDay, dayStart);
    const currentDay = isToday(day);
    const column = element('section', 'week-column single-day-column' + (currentDay ? ' today' : ''));
    const heading = element('div', 'week-heading');
    if (currentDay) {
        emphasizeCurrentDaySurface(column, 'var(--cal-surface)', true);
        emphasizeCurrentDayHeading(heading);
    }
    heading.textContent = formatDayHeading(
        day,
        { weekday: 'short', day: '2-digit', month: '2-digit' },
        calendarState.settings.showThreeDaysDayOfYear !== false,
        events.length,
        calendarState.settings.showThreeDaysEventCount !== false
    );
    bindDayOverview(column, day, events);
    column.appendChild(heading);

    const allDayEvents = events.filter(event => event.allDay);
    if (allDayEvents.length > 0) {
        const allDayList = element('div', 'single-day-all-day');
        allDayEvents.forEach(event => allDayList.appendChild(createWeekEventElement(event)));
        column.appendChild(allDayList);
    }

    const timedEvents = events.filter(event => !event.allDay);
    if (timedEvents.length > 0) {
        column.appendChild(createSingleDayTimeline(dayStart, dayEnd, timedEvents));
    }

    content.appendChild(column);
}

function createSingleDayTimeline(dayStart, dayEnd, events) {
    const entries = createTimelineEntries(dayStart, dayEnd, events);
    const range = timelineMinuteRange(entries.map(entry => ({
        ...entry,
        dayStartTimestamp: dayStart.getTime()
    })));
    const timeline = element('div', 'single-day-timeline');
    const scale = element('div', 'single-day-timescale');
    const canvas = element('div', 'single-day-timeline-canvas');
    scale.style.height = `${range.height}px`;
    canvas.style.height = `${range.height}px`;
    appendTimelineHourLabels(scale, dayStart, range);
    appendTimelineHourLines(canvas, range);
    appendTimelineEvents(canvas, dayStart, entries, range);
    timeline.append(scale, canvas);
    return timeline;
}

function createTimelineEntries(dayStart, dayEnd, events) {
    const dayStartTimestamp = dayStart.getTime();
    const dayEndTimestamp = dayEnd.getTime();
    const minimumDisplayDuration = 30 * 60_000;
    const entries = events.map((event, index) => {
        const startTimestamp = Math.max(dayStartTimestamp, eventStart(event).getTime());
        const rawEndTimestamp = Math.min(dayEndTimestamp, eventEnd(event).getTime());
        const endTimestamp = Math.min(
            dayEndTimestamp,
            Math.max(startTimestamp + minimumDisplayDuration, rawEndTimestamp)
        );
        return { event, index, startTimestamp, endTimestamp };
    });

    buildWeekEventOverlapGroups(entries).forEach(group => {
        const laneCount = group.reduce((maximum, entry) => Math.max(maximum, entry.lane + 1), 1);
        group.forEach(entry => { entry.laneCount = laneCount; });
    });
    return entries;
}

function timelineMinuteRange(entries) {
    const minute = 60_000;
    const earliestMinute = Math.max(0, Math.floor(Math.min(...entries.map(entry =>
        (entry.startTimestamp - entry.dayStartTimestamp) / minute
    ))));
    const latestMinute = Math.min(24 * 60, Math.ceil(Math.max(...entries.map(entry =>
        (entry.endTimestamp - entry.dayStartTimestamp) / minute
    ))));
    const startMinute = Math.floor(earliestMinute / 60) * 60;
    const endMinute = Math.min(24 * 60, Math.max(
        startMinute + 120,
        Math.ceil(latestMinute / 60) * 60
    ));
    const pixelsPerMinute = 1;
    return {
        startMinute,
        endMinute,
        pixelsPerMinute,
        height: Math.max(120, Math.round((endMinute - startMinute) * pixelsPerMinute))
    };
}

function appendTimelineHourLabels(container, dayStart, range) {
    const minute = 60_000;
    for (let tick = range.startMinute; tick <= range.endMinute; tick += 60) {
        const top = Math.min(range.height, Math.round((tick - range.startMinute) * range.pixelsPerMinute));
        const tickDate = new Date(dayStart.getTime() + (tick * minute));
        const label = element('span', 'single-day-hour-label');
        label.style.top = `${top}px`;
        label.textContent = formatTime(tickDate);
        container.appendChild(label);
    }
}

function appendTimelineHourLines(container, range) {
    for (let tick = range.startMinute; tick <= range.endMinute; tick += 60) {
        const top = Math.min(range.height, Math.round((tick - range.startMinute) * range.pixelsPerMinute));
        const line = element('span', 'single-day-hour-line');
        line.style.top = `${top}px`;
        container.appendChild(line);
    }
}

function appendTimelineEvents(container, dayStart, entries, range) {
    const minute = 60_000;
    const dayStartTimestamp = dayStart.getTime();
    entries.forEach(entry => {
        const item = createSingleDayTimelineEvent(entry.event, dayStart);
        const startMinute = (entry.startTimestamp - dayStartTimestamp) / minute;
        const endMinute = (entry.endTimestamp - dayStartTimestamp) / minute;
        const top = Math.max(0, (startMinute - range.startMinute) * range.pixelsPerMinute);
        const naturalHeight = Math.max(1, (endMinute - startMinute) * range.pixelsPerMinute);
        item.style.top = `${Math.round(top)}px`;
        item.style.height = `${Math.max(30, Math.round(naturalHeight - 2))}px`;
        item.style.setProperty('--single-day-lane', String(entry.lane || 0));
        item.style.setProperty('--single-day-lanes', String(entry.laneCount || 1));
        container.appendChild(item);
    });
}

function createSingleDayTimelineEvent(event, day) {
    const item = element('button', 'single-day-timeline-event');
    item.type = 'button';
    item.style.setProperty('--event-color', safeColor(event.calendarColor));
    markCalendarEntry(item, event);
    item.setAttribute(
        'aria-label',
        `${eventDisplaySummary(event) || t('Untitled event')}, ${eventDayTimes(event, day).join(' – ')}`
    );

    const title = document.createElement('strong');
    title.textContent = eventDisplaySummary(event) || t('Untitled event');
    const time = element('span', 'single-day-timeline-time');
    time.textContent = eventDayTimes(event, day)[0];
    item.append(title, time);
    item.addEventListener('click', () => openEventDetails(event));
    return item;
}

function renderDayColumns(days, className, showDayOfYear, showEventCount) {
    const rangeStart = startOfDay(days[0]);
    const rangeEnd = addDays(startOfDay(days[days.length - 1]), 1);
    const eventsByDay = visibleCalendarEventsByDay(rangeStart, rangeEnd);
    const grid = element('div', className);
    days.forEach(day => {
        const currentDay = isToday(day);
        const column = element('section', 'week-column' + (currentDay ? ' today' : ''));
        const dayEnd = addDays(day, 1);
        const events = eventsForIndexedDay(eventsByDay, day);
        const heading = element('div', 'week-heading');
        if (currentDay) {
            emphasizeCurrentDaySurface(column, 'var(--cal-surface)', true);
            emphasizeCurrentDayHeading(heading);
        }
        heading.textContent = formatDayHeading(
            day,
            { weekday: 'short', day: '2-digit', month: '2-digit' },
            showDayOfYear,
            events.length,
            showEventCount
        );
        bindDayOverview(column, day, events);
        column.appendChild(heading);
        const eventList = element('div', 'week-events');
        renderWeekEventLayout(eventList, events, day, dayEnd);
        column.appendChild(eventList);
        grid.appendChild(column);
    });
    content.appendChild(grid);
    return grid;
}

function renderWeekEventLayout(eventList, events, dayStart, dayEnd) {
    const timedEvents = [];
    const fallbackEvents = [];

    events.forEach((event, index) => {
        if (event.allDay) {
            eventList.appendChild(createWeekEventElement(event));
            return;
        }

        const startTimestamp = Math.max(eventStart(event).getTime(), dayStart.getTime());
        const endTimestamp = Math.min(eventEnd(event).getTime(), dayEnd.getTime());
        if (!Number.isFinite(startTimestamp) || !Number.isFinite(endTimestamp)) {
            fallbackEvents.push(event);
            return;
        }

        timedEvents.push({
            event,
            index,
            startTimestamp,
            endTimestamp: Math.max(startTimestamp + 1, endTimestamp)
        });
    });

    fallbackEvents.forEach(event => eventList.appendChild(createWeekEventElement(event, dayStart)));
    buildWeekEventOverlapGroups(timedEvents).forEach(group => {
        const laneCount = group.reduce((maximum, entry) => Math.max(maximum, entry.lane + 1), 1);
        if (laneCount <= 1) {
            group.forEach(entry => eventList.appendChild(createWeekEventElement(entry.event, dayStart)));
            return;
        }

        const overlapGroup = element('div', 'week-event-overlap-group');
        overlapGroup.style.setProperty('--week-event-columns', String(laneCount));
        const lanes = Array.from({ length: laneCount }, () => element('div', 'week-event-overlap-lane'));
        group.forEach(entry => lanes[entry.lane].appendChild(createWeekEventElement(entry.event, dayStart)));
        lanes.forEach(lane => overlapGroup.appendChild(lane));
        eventList.appendChild(overlapGroup);
    });
}

function buildWeekEventOverlapGroups(entries) {
    const sortedEntries = [...entries].sort((left, right) =>
        (left.startTimestamp - right.startTimestamp)
        || (left.endTimestamp - right.endTimestamp)
        || (left.index - right.index)
    );
    const groups = [];
    let group = [];
    let groupEnd = Number.NEGATIVE_INFINITY;

    const finishGroup = () => {
        if (group.length === 0) return;
        const laneEnds = [];
        group.forEach(entry => {
            let lane = laneEnds.findIndex(laneEnd => laneEnd <= entry.startTimestamp);
            if (lane < 0) {
                lane = laneEnds.length;
                laneEnds.push(entry.endTimestamp);
            } else {
                laneEnds[lane] = entry.endTimestamp;
            }
            entry.lane = lane;
        });
        groups.push(group);
        group = [];
        groupEnd = Number.NEGATIVE_INFINITY;
    };

    sortedEntries.forEach(entry => {
        if (group.length > 0 && entry.startTimestamp >= groupEnd) finishGroup();
        group.push(entry);
        groupEnd = Math.max(groupEnd, entry.endTimestamp);
    });
    finishGroup();

    return groups;
}

function createWeekEventElement(event, day) {
    const item = element('div', 'week-event');
    item.style.setProperty('--event-color', safeColor(event.calendarColor));
    markCalendarEntry(item, event);
    item.tabIndex = 0;
    item.addEventListener('click', () => openEventDetails(event));
    item.addEventListener('keydown', key => { if (key.key === 'Enter') openEventDetails(event); });
    const title = document.createElement('strong');
    title.textContent = eventDisplaySummary(event) || t('Untitled event');
    const time = document.createElement('span');
    const timeParts = [event.allDay ? t('All day') : eventDayTimes(event, day)[0]];
    if (calendarState.settings.showAnniversaryType !== false) timeParts.push(annualEventLabel(event));
    time.textContent = timeParts.filter(Boolean).join(' · ');
    item.append(title, time);
    return item;
}

function getVisibleDays(start, count) {
    const days = [];
    let day = startOfDay(start);
    while (days.length < count) {
        if (calendarState.settings.showWeekends !== false || !isWeekend(day)) {
            days.push(day);
        }
        day = addDays(day, 1);
    }
    return days;
}

function monthGridRange(month) {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const showWeekends = calendarState.settings.showWeekends !== false;
    let firstVisible = first;
    let lastVisible = last;
    while (!showWeekends && isWeekend(firstVisible)) firstVisible = addDays(firstVisible, 1);
    while (!showWeekends && isWeekend(lastVisible)) lastVisible = addDays(lastVisible, -1);

    return {
        start: startOfWeek(firstVisible),
        end: addDays(startOfWeek(lastVisible), 7)
    };
}

function renderMonth() {
    const monthCount = viewPeriod('month');
    const firstMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
    const lastMonth = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + monthCount - 1, 1);
    const monthAfterLast = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + monthCount, 1);
    const showOverflowDays = calendarState.settings.showMonthOverflowDays === true;
    const rangeStart = showOverflowDays ? monthGridRange(firstMonth).start : firstMonth;
    const rangeEnd = showOverflowDays ? monthGridRange(lastMonth).end : monthAfterLast;
    const eventsByDay = visibleCalendarEventsByDay(rangeStart, rangeEnd);
    for (let offset = 0; offset < monthCount; offset++) {
        const month = new Date(cursorDate.getFullYear(), cursorDate.getMonth() + offset, 1);
        const section = element('section', 'month-section');
        if (monthCount > 1) {
            const heading = element('div', 'month-section-title');
            heading.textContent = formatMonth(month);
            section.appendChild(heading);
        }
        section.appendChild(createMonthGrid(month, monthCount === 1, eventsByDay));
        content.appendChild(section);
    }
}

function createMonthGrid(month, fillAvailableHeight, eventsByDay) {
    const showWeekends = calendarState.settings.showWeekends !== false;
    const showOverflowDays = calendarState.settings.showMonthOverflowDays === true;
    const { start: gridStart, end: gridEnd } = monthGridRange(month);
    const days = [];
    for (let day = gridStart; day < gridEnd; day = addDays(day, 1)) {
        days.push(day);
    }

    const visibleDays = days.filter(day => showWeekends || !isWeekend(day));
    const columnCount = showWeekends ? 7 : 5;
    const rowCount = Math.max(1, Math.ceil(visibleDays.length / columnCount));
    const grid = element('div', 'calendar-grid' + (showWeekends ? '' : ' hide-weekends'));
    grid.style.gridTemplateRows = fillAvailableHeight
        ? `auto repeat(${rowCount}, minmax(0, 1fr))`
        : `auto repeat(${rowCount}, minmax(82px, 1fr))`;

    const weekdays = Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(new Date()), index))
        .filter(day => showWeekends || !isWeekend(day));
    weekdays.forEach(day => {
        const header = element('div', 'weekday');
        header.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day);
        grid.appendChild(header);
    });

    visibleDays.forEach(day => {
        const outside = day.getMonth() !== month.getMonth();
        const cell = element('div', 'month-day');
        if (outside && !showOverflowDays) {
            cell.classList.add('month-day-empty');
            cell.setAttribute('aria-hidden', 'true');
            grid.appendChild(cell);
            return;
        }
        if (outside) cell.classList.add('outside');

        if (isToday(day)) cell.classList.add('today');
        const dayHeader = element('div', 'month-day-header');
        if (calendarState.settings.showMonthCalendarWeek === true
            && (day.getDay() === 1 || day.getDate() === 1)) {
            const calendarWeek = element('span', 'month-week-number');
            calendarWeek.textContent = formatCalendarWeekLabel([day]);
            dayHeader.appendChild(calendarWeek);
        }

        const dateMeta = element('div', 'month-day-date');
        const number = element('div', 'day-number');
        number.textContent = String(day.getDate());
        if (isToday(day)) emphasizeCurrentMonthDay(cell, number);
        dateMeta.appendChild(number);
        if (calendarState.settings.showMonthDayOfYear !== false) {
            const dayOfYearMeta = element('span', 'month-day-of-year');
            dayOfYearMeta.textContent = `${t('Day')} ${dayOfYear(day)}/${daysInYear(day)}`;
            dateMeta.appendChild(dayOfYearMeta);
        }
        dayHeader.appendChild(dateMeta);
        cell.appendChild(dayHeader);

        const events = [...eventsForIndexedDay(eventsByDay, day)].sort(compareEventsForDisplay);
        const eventList = element('div', 'month-events');
        cell.appendChild(eventList);
        monthEventData.set(eventList, { day, events });
        renderMonthEventPreview(eventList, day, events);
        bindMonthDayOverview(cell, day, events);
        grid.appendChild(cell);
    });
    return grid;
}

function bindMonthDayOverview(cell, day, events) {
    cell.classList.add('month-day-overview-enabled');
    cell.addEventListener('click', clickEvent => {
        if (clickEvent.target.closest?.('button, a, input, select, textarea, label')) return;
        openDayEvents(day, events);
    });
}

function bindDayOverview(target, day, events) {
    target.classList.add('day-overview-enabled');
    target.addEventListener('click', clickEvent => {
        if (clickEvent.target.closest?.('button, a, input, select, textarea, label, .week-event')) return;
        openDayEvents(day, events);
    });
}

function renderMonthEventPreview(container, day, events) {
    container.replaceChildren();
    const visibleCount = Math.min(3, events.length);
    events.slice(0, visibleCount).forEach(event => container.appendChild(createMonthEventChip(event, day)));
    if (events.length > visibleCount) {
        container.appendChild(createMoreEventsButton(day, events, events.length - visibleCount));
    }
}

function scheduleMonthEventLayout() {
    if (monthLayoutFrame !== null) cancelAnimationFrame(monthLayoutFrame);
    monthLayoutFrame = requestAnimationFrame(() => {
        monthLayoutFrame = null;
        document.querySelectorAll('.month-events').forEach(container => {
            const data = monthEventData.get(container);
            if (data) fitMonthEventContainer(container, data.day, data.events);
        });
    });
}

function fitMonthEventContainer(container, day, events) {
    if (container.clientHeight <= 0) return;

    container.replaceChildren();
    const visibleChips = [];

    for (const event of events) {
        const chip = createMonthEventChip(event, day);
        container.appendChild(chip);
        if (container.scrollHeight > container.clientHeight) {
            chip.remove();
            break;
        }
        visibleChips.push(chip);
    }

    if (visibleChips.length >= events.length) return;

    const more = createMoreEventsButton(day, events, events.length - visibleChips.length);
    container.appendChild(more);
    while (container.scrollHeight > container.clientHeight && visibleChips.length > 0) {
        visibleChips.pop().remove();
        more.textContent = '+' + (events.length - visibleChips.length) + ' ' + t('more');
    }
}

function createMonthEventChip(event, day) {
    const chip = element('button', 'event-chip');
    chip.type = 'button';
    chip.style.setProperty('--event-color', safeColor(event.calendarColor));
    markCalendarEntry(chip, event);
    const occasion = calendarState.settings.showAnniversaryType !== false ? annualEventLabel(event) : '';
    chip.textContent = (event.allDay ? '' : eventDayTimes(event, day)[0] + ' ')
        + (eventDisplaySummary(event) || t('Untitled event'))
        + (occasion ? ' · ' + occasion : '');
    chip.addEventListener('click', () => openEventDetails(event));
    return chip;
}

function createMoreEventsButton(day, events, hiddenCount) {
    const more = element('button', 'more-events');
    more.type = 'button';
    more.textContent = '+' + hiddenCount + ' ' + t('more');
    more.addEventListener('click', () => openDayEvents(day, events));
    return more;
}


function openDayEvents(day, events) {
    selectedDayEventsDate = startOfDay(day);
    document.getElementById('day-events-dialog-title').textContent = formatDayEventsTitle(day);
    const visibleEvents = [...events].sort(compareEventsForDisplay);
    const count = visibleEvents.length;
    document.getElementById('day-events-count').textContent = `${count} ${t(count === 1 ? 'Event' : 'Events')}`;

    const createButton = document.getElementById('day-events-create-button');
    const canCreate = hasActionBridge() && calendarState.calendars.some(calendar => calendar.canWrite);
    createButton.classList.toggle('hidden', !canCreate);

    const list = document.getElementById('day-events-list');
    list.replaceChildren();
    visibleEvents.forEach(event => {
        const item = element('button', 'day-event-item');
        item.type = 'button';
        item.style.setProperty('--event-color', safeColor(event.calendarColor));
        markCalendarEntry(item, event);
        const time = element('span', 'day-event-time');
        time.textContent = event.allDay ? t('All day') : eventDayTimes(event, day).join(' – ');
        const summary = element('span', 'day-event-summary');
        summary.textContent = eventDisplaySummary(event) || t('Untitled event');
        item.append(time, summary);
        const metaParts = [];
        if (calendarState.settings.showCalendarName !== false && event.calendarName) metaParts.push(event.calendarName);
        if (calendarState.settings.showAnniversaryType !== false) metaParts.push(annualEventLabel(event));
        if (metaParts.filter(Boolean).length > 0) {
            const calendar = element('span', 'day-event-calendar');
            calendar.textContent = metaParts.filter(Boolean).join(' · ');
            item.appendChild(calendar);
        }
        item.addEventListener('click', () => {
            dayEventsDialog.close();
            openEventDetails(event);
        });
        list.appendChild(item);
    });
    dayEventsDialog.showModal();
}

function compareEventsForDisplay(left, right) {
    if (Boolean(left.allDay) !== Boolean(right.allDay)) return left.allDay ? -1 : 1;
    return eventStart(left).getTime() - eventStart(right).getTime();
}

function formatDayEventsTitle(day) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(day);
}

function renderEmpty(title, description) {
    const box = element('div', 'empty-state');
    const inner = document.createElement('div');
    const symbol = element('span', 'empty-symbol');
    symbol.textContent = '◷';
    const heading = document.createElement('strong');
    heading.textContent = t(title);
    const text = document.createElement('div');
    text.style.marginTop = '5px';
    text.style.fontSize = '.78em';
    text.textContent = t(description);
    inner.append(symbol, heading, text);
    box.appendChild(inner);
    content.appendChild(box);
}

function allCalendarInstanceIds() {
    return calendarState.calendars
        .map(calendar => Number(calendar.instanceId))
        .filter(instanceId => instanceId > 0);
}

function normalizeVisibleCalendarIds() {
    if (!(visibleCalendarIds instanceof Set)) return;

    const availableIds = new Set(allCalendarInstanceIds());
    visibleCalendarIds = new Set(
        Array.from(visibleCalendarIds).filter(instanceId => availableIds.has(instanceId))
    );
    if (visibleCalendarIds.size === availableIds.size) visibleCalendarIds = null;
}

function effectiveVisibleCalendarIds() {
    return visibleCalendarIds instanceof Set
        ? new Set(visibleCalendarIds)
        : new Set(allCalendarInstanceIds());
}

function visibleCalendarCount() {
    return effectiveVisibleCalendarIds().size;
}

function calendarFilterActive() {
    return visibleCalendarIds instanceof Set;
}

function visibleCalendarEvents() {
    if (!calendarFilterActive()) return calendarState.events;
    return calendarState.events.filter(event => visibleCalendarIds.has(Number(event.calendarInstanceId)));
}

function visibleCalendarEventsByDay(rangeStart, rangeEnd) {
    const firstDay = startOfDay(rangeStart);
    const lastDayExclusive = startOfDay(rangeEnd);
    const eventsByDay = new Map();
    if (!Number.isFinite(firstDay.getTime())
        || !Number.isFinite(lastDayExclusive.getTime())
        || lastDayExclusive <= firstDay) {
        return eventsByDay;
    }

    for (let day = firstDay; day < lastDayExclusive; day = addDays(day, 1)) {
        eventsByDay.set(dayKey(day), []);
    }

    visibleCalendarEvents().forEach(event => {
        const eventStartDate = eventStart(event);
        let eventEndDate = eventEnd(event);
        if (!Number.isFinite(eventStartDate.getTime()) || !Number.isFinite(eventEndDate.getTime())) return;
        if (eventEndDate <= eventStartDate) {
            eventEndDate = new Date(eventStartDate.getTime() + 1);
        }
        if (eventStartDate >= lastDayExclusive || eventEndDate <= firstDay) return;

        let day = startOfDay(eventStartDate < firstDay ? firstDay : eventStartDate);
        while (day < eventEndDate && day < lastDayExclusive) {
            const dayEvents = eventsByDay.get(dayKey(day));
            if (dayEvents) dayEvents.push(event);
            day = addDays(day, 1);
        }
    });

    return eventsByDay;
}

function eventsForIndexedDay(eventsByDay, day) {
    return eventsByDay.get(dayKey(day)) || [];
}

// Display-only clipping: never change the original event used for editing or syncing.
function eventDayTimes(event, day = eventStart(event)) {
    const start = eventStart(event);
    const end = eventEnd(event);
    const dayStart = startOfDay(day);
    const dayEnd = addDays(dayStart, 1);
    return [
        formatTime(start < dayStart ? dayStart : start),
        end >= dayEnd ? '24:00' : formatTime(end)
    ];
}

function dailyViewEntries(events, rangeStart, rangeEnd) {
    const entries = [];
    events.forEach(event => {
        if (!eventOverlaps(event, rangeStart, rangeEnd)) return;
        const start = eventStart(event);
        let day = startOfDay(start);
        const end = new Date(Math.max(eventEnd(event).getTime(), start.getTime() + 1));
        if (day < rangeStart) day = startOfDay(rangeStart);
        while (day < end && day < rangeEnd) {
            entries.push({ event, date: startOfDay(day) });
            day = addDays(day, 1);
        }
    });
    entries.sort((left, right) => left.date.getTime() - right.date.getTime()
        || compareEventsForDisplay(left.event, right.event));
    return entries;
}

function updateCalendarFilterButton() {
    const button = document.getElementById('calendar-filter-button');
    const total = calendarState.calendars.length;
    const visible = visibleCalendarCount();
    const active = calendarFilterActive();
    button.disabled = total === 0;
    button.classList.toggle('filter-active', active);
    const label = active
        ? `${t('Filter calendars')} (${visible}/${total})`
        : t('Filter calendars');
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(active));
}

function openCalendarFilter() {
    pendingCalendarFilterIds = effectiveVisibleCalendarIds();
    renderCalendarFilterOptions();
    calendarFilterDialog.showModal();
}

function renderCalendarFilterOptions() {
    calendarFilterOptions.replaceChildren();
    calendarState.calendars.forEach(calendar => {
        const instanceId = Number(calendar.instanceId);
        const option = element('label', 'calendar-filter-option');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = pendingCalendarFilterIds.has(instanceId);
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) pendingCalendarFilterIds.add(instanceId);
            else pendingCalendarFilterIds.delete(instanceId);
        });
        const color = element('span', 'calendar-filter-color');
        color.style.setProperty('--event-color', safeColor(calendar.color));
        const name = element('span', 'calendar-filter-name');
        name.textContent = calendar.name || t('Calendar');
        option.append(checkbox, color, name);
        calendarFilterOptions.appendChild(option);
    });
}

function setPendingCalendarFilter(selectAll) {
    pendingCalendarFilterIds = selectAll
        ? new Set(allCalendarInstanceIds())
        : new Set();
    renderCalendarFilterOptions();
}

function applyCalendarFilter() {
    const allIds = allCalendarInstanceIds();
    visibleCalendarIds = pendingCalendarFilterIds.size === allIds.length
        ? null
        : new Set(pendingCalendarFilterIds);
    calendarFilterDialog.close();
    persistClientViewState();
    render();
}

// Keep the source color bar independent of the optional role marker.
function markCalendarEntry(node, event) {
    node.dataset.entryRole = event.task ? (event.taskCompleted ? 'ok' : 'task') : 'event';
}

function eventDisplaySummary(event) {
    const displaySummary = String(event?.displaySummary || '').trim();
    const summary = displaySummary || taskPlainSummary(event?.summary);
    if (!event?.task) return summary;
    const continued = event.taskRolledForward ? ' ↻' : '';
    return `${event.taskCompleted ? '☑' : '☐'}${continued} ${summary}`.trim();
}

function taskPlainSummary(summary) {
    return String(summary || '').trim()
        .replace(/^(?:\[OC:(?:TODO|DONE)(?::(?:FOLLOW|KEEP))?\]|☐↻|☑↻|☐|☑)\s*/u, '')
        .trim();
}

function taskRollForwardScope(event) {
    const scope = String(event?.taskRollForwardScope || '').trim().toLowerCase();
    if (['occurrence', 'following', 'disabled'].includes(scope)) return scope;
    return event?.taskFollowPlanned ? 'following' : 'occurrence';
}

function microsoftTodoIdentity(event) {
    if (String(event?.sourceType || '').trim().toLowerCase() !== 'microsoft-todo') return {};
    return {
        sourceType: 'microsoft-todo',
        taskProvider: 'microsoft-todo',
        taskId: String(event?.taskId || ''),
        taskListId: String(event?.taskListId || '')
    };
}

function editableEventSummary(event) {
    if (!event?.task) return String(event?.summary || '').trim();
    return String(event?.displaySummary || '').trim() || taskPlainSummary(event?.summary);
}

function loadTaskEditor(event) {
    eventTask.checked = Boolean(event?.task);
    eventTaskCompleted.checked = Boolean(event?.taskCompleted);
    eventTaskRollForwardScope.value = taskRollForwardScope(event);
    updateTaskControls();
}

function updateTaskControls() {
    const enabled = eventTask.checked;
    eventTask.disabled = !eventDialogEditable
        || String(selectedEvent?.sourceType || '').trim().toLowerCase() === 'microsoft-todo';
    eventTaskCompletedRow.classList.toggle('hidden', !enabled);
    eventTaskCompleted.disabled = !eventDialogEditable || !enabled;
    const recurring = eventRecurrenceFrequency.value !== 'none' || Boolean(selectedEvent?.recurring)
        || Boolean(selectedEvent?.taskNativeRecurrence?.pattern);
    const microsoftTodo = enabled && selectedCalendarUsesMicrosoftTodo();
    const canFollow = Boolean(selectedCalendarEntry()?.canUpdateFollowing);
    eventTaskRollForwardScopeRow.classList.toggle('hidden', !enabled || !recurring || microsoftTodo);
    eventMicrosoftTodoRecurrenceNote.classList.toggle('hidden', !enabled || !recurring || !microsoftTodo);
    eventTaskRollForwardScope.disabled = !eventDialogEditable || !enabled || !recurring || microsoftTodo;
    const followingOption = eventTaskRollForwardScope.querySelector('option[value="following"]');
    followingOption.disabled = !canFollow;
    if (microsoftTodo) {
        eventTaskRollForwardScope.value = 'disabled';
    } else if (!recurring || (!canFollow && eventTaskRollForwardScope.value === 'following')) {
        eventTaskRollForwardScope.value = 'occurrence';
    }
    updateTaskMoveNote();

    ['event-all-day', 'event-end', 'event-location'].forEach(id => {
        document.getElementById(id).disabled = !eventDialogEditable || microsoftTodo;
    });

    if (!enabled || !eventDialogEditable) return;

    eventAnniversaryType.value = '';
    eventAnniversaryDate.value = '';
    eventAnniversaryDateRow.classList.add('hidden');
    const allDayInput = document.getElementById('event-all-day');
    const start = readInputDate(document.getElementById('event-start').value) || new Date();
    const displayedEnd = readInputDate(document.getElementById('event-end').value);
    if (!allDayInput.checked || !displayedEnd || dayKey(displayedEnd) !== dayKey(start)) {
        setDateInputs(start, start, true);
        allDayInput.checked = true;
        updateEventStateDefaults();
    }
}

function updateTaskMoveNote() {
    if (!eventDialogEditable || !eventIsRecurring(selectedEvent)
        || ['series', 'following'].includes(selectedEvent?.writeScope)) return;
    const note = document.getElementById('dialog-note');
    const moving = Number(eventCalendarInput.value) !== Number(selectedEvent?.calendarInstanceId);
    const scope = eventTaskRollForwardScope.value;
    note.textContent = eventTask.checked && scope === 'following' && moving
        ? t('This and all following tasks will be moved to the selected calendar.')
        : eventTask.checked && scope === 'following'
        ? t('Changing the date moves this and all following occurrences. Existing following exceptions will be reset.')
        : eventTask.checked && scope === 'disabled'
        ? t('Overdue tasks will remain on their original date until you move them manually.')
        : t('Only this occurrence of the recurring event will be changed.');
    note.classList.remove('hidden');
}

function resetAnniversaryEditor() {
    eventAnniversaryType.value = '';
    eventAnniversaryDate.max = localDate(new Date());
    eventAnniversaryDate.value = '';
    eventAnniversaryDateRow.classList.add('hidden');
    eventAnniversaryDate.required = false;
    updateAnniversaryDateLabel();
}

function annualEventType(event) {
    const type = String(event?.anniversaryType || '').trim().toLowerCase();
    if (['birthday', 'anniversary', 'wedding', 'death'].includes(type)) return type;
    return event?.birthday ? 'birthday' : '';
}

function annualEventLabel(event) {
    return {
        birthday: t('Birthday'),
        anniversary: t('Anniversary'),
        wedding: t('Wedding anniversary'),
        death: t('Death anniversary')
    }[annualEventType(event)] || '';
}

function annualEventDate(event) {
    const date = String(event?.anniversaryDate || '').trim();
    if (date) return date;
    return event?.birthday ? String(event.birthDate || '') : '';
}

function loadAnniversaryEditor(event) {
    eventAnniversaryType.value = annualEventType(event);
    eventAnniversaryDate.max = localDate(new Date());
    eventAnniversaryDate.value = eventAnniversaryType.value ? annualEventDate(event) : '';
    eventAnniversaryDateRow.classList.toggle('hidden', !eventAnniversaryType.value);
    updateAnniversaryDateLabel();
}

function anniversaryEditorEditable() {
    const calendar = selectedCalendarEntry();
    if (!eventDialogEditable || !calendar?.canWrite || eventTask.checked) return false;
    if (selectedEvent === null) return Boolean(calendar.canCreateRecurrence);
    if (!selectedEvent.recurring) {
        const moving = Number(calendar.instanceId || 0) !== Number(selectedEvent.calendarInstanceId || 0);
        return Boolean(moving ? calendar.canCreateRecurrence : calendar.canUpdateRecurrence);
    }
    return selectedEvent.writeScope === 'series'
        && Boolean(selectedEvent.canUpdateSeries)
        && Boolean(calendar.canUpdateRecurrence);
}

function anniversaryRecurrence() {
    return { frequency: 'YEARLY', interval: 1, endMode: 'never' };
}

function updateAnniversaryDateLabel() {
    const labels = {
        birthday: 'Birth date',
        anniversary: 'Anniversary date',
        wedding: 'Wedding date',
        death: 'Date of death'
    };
    eventAnniversaryDateLabel.textContent = t(labels[eventAnniversaryType.value] || 'Anniversary date');
}

function updateAnniversaryControls() {
    let type = String(eventAnniversaryType.value || '');
    const editable = anniversaryEditorEditable();
    if (type && eventDialogEditable && !editable && !annualEventType(selectedEvent)) {
        eventAnniversaryType.value = '';
        eventAnniversaryDate.value = '';
        type = '';
    }
    eventAnniversaryType.disabled = !editable;
    eventAnniversaryDateRow.classList.toggle('hidden', !type);
    eventAnniversaryDate.disabled = !editable || !type;
    eventAnniversaryDate.required = editable && Boolean(type);
    updateAnniversaryDateLabel();

    const allDayInput = document.getElementById('event-all-day');
    if (type && editable) {
        allDayInput.checked = true;
        allDayInput.disabled = true;
        eventRecurrenceRow.classList.remove('hidden');
        eventRecurrenceFrequency.value = 'yearly';
        eventRecurrenceInterval.value = '1';
        eventRecurrenceEndMode.value = 'never';
        eventRecurrenceFrequency.disabled = true;
        eventRecurrenceOptions.classList.add('hidden');
    } else {
        allDayInput.disabled = !eventDialogEditable || eventTask.checked;
    }
    synchronizeIPSViewEventStatePickers();
}

function datePickerMonthDays(year, month) {
    const first = new Date(year, month, 1, 12);
    const offset = (first.getDay() + 6) % 7;
    return Array.from({length: 42}, (_, index) => new Date(year, month, 1 - offset + index, 12));
}

function datePickerInputValue(day, hours, minutes, allDay) {
    if (!(day instanceof Date) || !Number.isFinite(day.getTime())) return '';
    const date = `${String(day.getFullYear()).padStart(4, '0')}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    if (allDay) return date;
    if (!/^\d{1,2}$/.test(String(hours)) || !/^\d{1,2}$/.test(String(minutes))
        || Number(hours) > 23 || Number(minutes) > 59) return '';
    return `${date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function ipsViewDateText(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
    return match ? `${match[3]}.${match[2]}.${match[1]}` + (match[4] ? ` ${match[4]}:${match[5]}` : '') : '';
}

function ipsViewDateValue(text, allDay) {
    const match = /^(\d{2})\.(\d{2})\.(\d{4})(?: (\d{2}):(\d{2}))?$/.exec(text);
    if (!match || (!allDay && !match[4]) || (allDay && match[4])) return '';
    const [, day, month, year, hour = '00', minute = '00'] = match;
    if (+year < 1 || +hour > 23 || +minute > 59) return '';
    const date = new Date(0);
    date.setFullYear(+year, +month - 1, +day);
    date.setHours(+hour, +minute, 0, 0);
    if (date.getFullYear() !== +year || date.getMonth() !== +month - 1 || date.getDate() !== +day
        || date.getHours() !== +hour || date.getMinutes() !== +minute) return '';
    return `${year}-${month}-${day}` + (allDay ? '' : `T${hour}:${minute}`);
}

function initializeIPSViewDateSegments(input) {
    const editor = document.createElement('input');
    editor.type = 'text';
    editor.id = `${input.id}-segments`;
    editor.className = 'ips-date-segments';
    editor.autocomplete = 'off';
    editor.spellcheck = false;
    input.before(editor);
    input.classList.add('hidden');
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) label.htmlFor = editor.id;
    const ranges = () => input.type === 'date' ? [[0, 2], [3, 5], [6, 10]] : [[0, 2], [3, 5], [6, 10], [11, 13], [14, 16]];
    let reverseEntry = false;
    const sync = () => {
        editor.value = ipsViewDateText(input.value);
        editor.disabled = input.disabled;
        editor.readOnly = input.readOnly;
        editor.required = input.required;
        editor.placeholder = input.type === 'date' ? 'TT.MM.JJJJ' : 'TT.MM.JJJJ hh:mm';
        editor.setCustomValidity('');
    };
    input.ipsViewSync = sync;
    sync();
    let digits = '';
    const select = index => { digits = ''; editor.setSelectionRange(...ranges()[index]); };
    document.addEventListener('keydown', event => { if (event.key === 'Tab') reverseEntry = event.shiftKey; }, true);
    editor.addEventListener('focus', () => select(reverseEntry ? ranges().length - 1 : 0));
    editor.addEventListener('click', () => {
        const index = ranges().findIndex(([, end]) => editor.selectionStart <= end);
        select(index < 0 ? ranges().length - 1 : index);
    });
    editor.addEventListener('keydown', event => {
        const parts = ranges();
        let index = parts.findIndex(([, end]) => editor.selectionStart <= end);
        if (index < 0) index = parts.length - 1;
        if (!editor.readOnly && !event.ctrlKey && !event.metaKey && !event.altKey
            && (/^\d$/.test(event.key) || ['Backspace', 'Delete'].includes(event.key))) {
            event.preventDefault();
            const [start, end] = parts[index];
            if (!editor.value) editor.value = input.type === 'date' ? '00.00.0000' : '00.00.0000 00:00';
            digits = /^\d$/.test(event.key) ? (digits.length >= end - start ? '' : digits) + event.key : '';
            editor.value = editor.value.slice(0, start) + digits.padStart(end - start, '0') + editor.value.slice(end);
            editor.setSelectionRange(start, end);
            editor.dispatchEvent(new Event('input', {bubbles: true}));
            return;
        }
        if (event.key !== 'Tab') return;
        const next = index + (event.shiftKey ? -1 : 1);
        if (next < 0 || next >= parts.length) return;
        event.preventDefault();
        select(next);
    });
    const validate = () => {
        const value = ipsViewDateValue(editor.value, input.type === 'date');
        editor.setCustomValidity(value || (!editor.required && !editor.value) ? '' : t('Invalid date.'));
        return value;
    };
    editor.addEventListener('input', validate);
    const commit = () => {
        if (input.disabled || input.readOnly) return true;
        const value = validate();
        if (!value && (editor.required || editor.value)) {
            editor.reportValidity();
            return false;
        }
        if (value === input.value) return true;
        const previous = input.value;
        input.value = value;
        if (!input.validity.valid) {
            editor.setCustomValidity(input.validationMessage);
            input.value = previous;
            editor.reportValidity();
            return false;
        }
        input.dispatchEvent(new Event('input', {bubbles: true}));
        input.dispatchEvent(new Event('change', {bubbles: true}));
        return true;
    };
    editor.addEventListener('change', commit);
    // Programmatic segment keystrokes do not cause a native change on Windows.
    editor.addEventListener('blur', commit);
    input.ipsViewPendingCommit = () => {
        if (input.disabled || input.readOnly || editor.value === ipsViewDateText(input.value)) return () => true;
        const text = editor.value;
        return () => { editor.value = text; return commit(); };
    };
    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
    input.addEventListener('invalid', event => {
        event.preventDefault();
        editor.setCustomValidity(input.validationMessage);
        editor.reportValidity();
    });
    new MutationObserver(sync).observe(input, {attributes: true, attributeFilter: ['type', 'disabled', 'readonly', 'required']});
}

function commitIPSViewDateSegments() {
    // Snapshot both pending edits before the start update adjusts the end.
    const commits = ['event-start', 'event-end'].map(id =>
        document.getElementById(id).ipsViewPendingCommit?.() || (() => true));
    return commits.every(commit => commit());
}

function initializeIPSViewDatePickers() {
    if (calendarVisualization.mode !== 'ipsview') return;
    let closeActive = null;
    const locale = calendarVisualization.language || undefined;
    for (const id of ['event-start', 'event-end']) {
        const input = document.getElementById(id);
        if (!input || input.closest('.ips-date-field')) continue;
        const wrapper = element('div', 'ips-date-field');
        input.before(wrapper);
        wrapper.append(input);
        initializeIPSViewDateSegments(input);
        const trigger = element('button', 'secondary-button ips-date-trigger');
        trigger.type = 'button';
        trigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2m-8 3h2m4 0h2"/></svg>';
        trigger.setAttribute('aria-label', `${t('Date')} – ${t(id === 'event-start' ? 'Start' : 'End')}`);
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', `${id}-picker`);
        wrapper.append(trigger);
        const panel = element('div', 'ips-date-panel hidden');
        panel.id = `${id}-picker`;
        panel.setAttribute('role', 'group');
        panel.setAttribute('aria-label', trigger.getAttribute('aria-label'));
        wrapper.append(panel);
        let day;
        let month;
        let hours;
        let minutes;
        const close = (focus = false) => {
            panel.classList.add('hidden');
            panel.replaceChildren();
            trigger.setAttribute('aria-expanded', 'false');
            if (closeActive === close) closeActive = null;
            if (focus) trigger.focus();
        };
        const button = (text, action, parent = panel) => {
            const node = element('button', 'secondary-button');
            node.type = 'button';
            node.textContent = text;
            node.addEventListener('click', action);
            parent.append(node);
            return node;
        };
        const render = (focusDay = false) => {
            panel.replaceChildren();
            const nav = element('div', 'ips-date-nav');
            panel.append(nav);
            const changeMonth = delta => {
                month = new Date(month.getFullYear(), month.getMonth() + delta, 1, 12);
                render();
                panel.querySelectorAll('.ips-date-nav button')[delta < 0 ? 0 : 1]?.focus({preventScroll: true});
            };
            const formatMonth = value => new Intl.DateTimeFormat(locale, {month: 'long', year: 'numeric'}).format(value);
            const previous = button('‹', () => changeMonth(-1), nav);
            previous.setAttribute('aria-label', formatMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)));
            const title = element('span', '');
            title.textContent = formatMonth(month);
            title.setAttribute('aria-live', 'polite');
            nav.append(title);
            const next = button('›', () => changeMonth(1), nav);
            next.setAttribute('aria-label', formatMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)));
            const grid = element('div', 'ips-date-grid');
            panel.append(grid);
            for (let index = 0; index < 7; index++) {
                const label = element('span', '');
                label.textContent = new Intl.DateTimeFormat(locale, {weekday: 'short'}).format(new Date(2024, 0, 1 + index));
                grid.append(label);
            }
            let selectedButton;
            const choose = value => {
                day = value;
                month = new Date(day.getFullYear(), day.getMonth(), 1, 12);
                render(true);
            };
            for (const value of datePickerMonthDays(month.getFullYear(), month.getMonth())) {
                const cell = button(String(value.getDate()), () => choose(value), grid);
                const selected = datePickerInputValue(day, '', '', true) === datePickerInputValue(value, '', '', true);
                cell.setAttribute('aria-label', new Intl.DateTimeFormat(locale, {dateStyle: 'full'}).format(value));
                cell.setAttribute('aria-pressed', String(selected));
                cell.classList.toggle('ips-date-adjacent', value.getMonth() !== month.getMonth());
                cell.tabIndex = selected ? 0 : -1;
                if (selected) selectedButton = cell;
                cell.addEventListener('keydown', event => {
                    const offsets = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7};
                    if (!(event.key in offsets)) return;
                    event.preventDefault();
                    choose(new Date(value.getFullYear(), value.getMonth(), value.getDate() + offsets[event.key], 12));
                });
            }
            // Keep the displayed month keyboard-accessible after navigating away from the selection.
            if (!selectedButton) grid.querySelector('button').tabIndex = 0;
            const time = element('div', 'ips-date-time');
            panel.append(time);
            const numberInput = (caption, value, maximum) => {
                const label = element('label', '');
                label.textContent = t(caption);
                const field = document.createElement('input');
                field.type = 'number'; field.min = '0'; field.max = String(maximum); field.step = '1'; field.required = true;
                field.value = value;
                label.append(field); time.append(label);
                return field;
            };
            const hourInput = numberInput('Hours', hours, 23);
            const minuteInput = numberInput('Minutes', minutes, 59);
            const allDay = input.type === 'date';
            time.classList.toggle('hidden', allDay);
            hourInput.disabled = minuteInput.disabled = allDay;
            hourInput.addEventListener('input', () => { hours = hourInput.value; });
            minuteInput.addEventListener('input', () => { minutes = minuteInput.value; });
            const actions = element('div', 'ips-date-actions');
            panel.append(actions);
            button(t('Today'), () => choose(new Date()), actions);
            button(t('Cancel'), () => close(true), actions);
            button(t('Apply'), () => {
                if (input.disabled || input.readOnly) return close();
                if (!allDay && (!hourInput.reportValidity() || !minuteInput.reportValidity())) return;
                const value = datePickerInputValue(day, hours, minutes, allDay);
                if (!value) return;
                const previousValue = input.value;
                input.value = value;
                if (!input.reportValidity()) { input.value = previousValue; return; }
                close(true);
                input.dispatchEvent(new Event('input', {bubbles: true}));
                input.dispatchEvent(new Event('change', {bubbles: true}));
            }, actions);
            if (focusDay) selectedButton?.focus({preventScroll: true});
        };
        trigger.addEventListener('click', () => {
            if (input.disabled || input.readOnly) return;
            if (!panel.classList.contains('hidden')) return close();
            closeActive?.();
            day = readInputDate(input.value) || new Date();
            month = new Date(day.getFullYear(), day.getMonth(), 1, 12);
            hours = String(day.getHours()).padStart(2, '0');
            minutes = String(day.getMinutes()).padStart(2, '0');
            closeActive = close;
            render();
            panel.classList.remove('hidden');
            trigger.setAttribute('aria-expanded', 'true');
            panel.querySelector('[aria-pressed="true"]')?.focus({preventScroll: true});
        });
        document.addEventListener('click', event => {
            // Rendering a new month removes the clicked cell, but its event path
            // still identifies this picker as the original click destination.
            const inside = event.composedPath?.().includes(wrapper) || wrapper.contains(event.target);
            if (!inside) close();
        });
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || panel.classList.contains('hidden')) return;
            event.preventDefault(); event.stopImmediatePropagation(); close(true);
        }, true);
        const updateDisabled = () => { trigger.disabled = input.disabled || input.readOnly; close(); };
        new MutationObserver(updateDisabled).observe(input, {attributes: true, attributeFilter: ['disabled', 'readonly', 'type']});
        input.addEventListener('change', () => close());
        eventDialog.addEventListener('close', () => close());
        document.getElementById('event-all-day').addEventListener('change', () => close());
        updateDisabled();
    }
}

function suggestedAnniversaryDate() {
    const eventStart = readInputDate(document.getElementById('event-start').value);
    if (!eventStart) return '';

    const today = startOfDay(new Date());
    const month = eventStart.getMonth();
    const day = eventStart.getDate();
    let year = Math.min(eventStart.getFullYear(), today.getFullYear());

    while (year >= 1) {
        const candidate = new Date(year, month, day);
        if (candidate.getFullYear() === year
            && candidate.getMonth() === month
            && candidate.getDate() === day
            && candidate <= today) {
            return localDate(candidate);
        }
        --year;
    }

    return '';
}

function syncAnniversarySchedule() {
    if (!eventAnniversaryType.value || !anniversaryEditorEditable()) return;
    const anniversaryDate = readInputDate(eventAnniversaryDate.value);
    if (!anniversaryDate) return;
    const end = addDays(anniversaryDate, 1);
    document.getElementById('event-all-day').checked = true;
    setDateInputs(anniversaryDate, end, true, true);
    eventRecurrenceFrequency.value = 'yearly';
    eventRecurrenceInterval.value = '1';
    eventRecurrenceEndMode.value = 'never';
}

function anniversaryEditorChange() {
    if (!anniversaryEditorEditable()) return null;
    const type = String(eventAnniversaryType.value || '');
    const date = type ? String(eventAnniversaryDate.value || '') : '';
    if (type && !date) return null;
    if (selectedEvent === null) {
        return type ? { enabled: true, type, date } : null;
    }
    const oldType = annualEventType(selectedEvent);
    const oldDate = oldType ? annualEventDate(selectedEvent) : '';
    if (type === oldType && (!type || date === oldDate)) return null;
    return { enabled: Boolean(type), type, date };
}

const icsImportMaximumBytes = 1024 * 1024;
function icsImportText(value) {
    return t(value);
}

function providerLinkText(value) {
    return t(value);
}

function externalLinkActionLabel(value) {
    return calendarVisualization.mode === 'ipsview' ? t('Copy link') : providerLinkText(value);
}

function providerEventUrl(event) {
    const value = String(event?.url || '').trim();
    if (!value) return '';

    let url;
    try {
        url = new URL(value);
    } catch (error) {
        return '';
    }
    if (url.protocol !== 'https:') return '';

    const host = url.hostname.toLowerCase();
    const path = url.pathname.toLowerCase();
    const googleCalendar = (host === 'calendar.google.com' || host === 'www.google.com')
        && path.startsWith('/calendar/');
    const microsoftCalendar = ['outlook.office.com', 'outlook.office365.com', 'outlook.live.com'].includes(host);

    return googleCalendar || microsoftCalendar ? url.href : '';
}

function openProviderEvent() {
    if (!selectedEvent) return;
    const url = providerEventUrl(selectedEvent);
    if (!url) return;
    if (calendarVisualization.mode === 'ipsview') {
        void copyExternalLink(url, selectedEvent);
        return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
}

function showExternalLinkFeedback(url, copied) {
    const status = document.getElementById('details-external-link-status');
    const input = document.getElementById('details-external-link-input');
    status.textContent = t(copied
        ? 'Link copied to clipboard.'
        : 'Automatic copying is unavailable. Select this link and copy it manually.');
    status.classList.remove('hidden');
    input.value = copied ? '' : url;
    input.classList.toggle('hidden', copied);
    if (!copied) {
        input.focus();
        input.select();
    }
}

async function copyExternalLink(url, event) {
    if (!url) return;
    const field = document.createElement('textarea');
    field.value = url;
    field.readOnly = true;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    eventDetailsDialog.append(field);
    field.select();
    let copied = false;
    try {
        copied = document.execCommand('copy');
    } catch (_) {
        // The IPSView client may not expose the legacy clipboard command.
    } finally {
        field.remove();
    }
    if (!copied && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(url);
            copied = true;
        } catch (_) {
            // Keep the validated URL selectable when clipboard access is denied.
        }
    }
    if (eventDetailsDialog.open && selectedEvent === event) {
        showExternalLinkFeedback(url, copied);
    }
}

function unfoldIcsLines(value) {
    const lines = [];
    String(value || '').replace(/\r\n?/g, '\n').split('\n').forEach(line => {
        if ((line.startsWith(' ') || line.startsWith('\t')) && lines.length > 0) {
            lines[lines.length - 1] += line.slice(1);
        } else {
            lines.push(line);
        }
    });
    return lines;
}

function parseIcsProperty(line) {
    const separator = line.indexOf(':');
    if (separator <= 0) return null;
    const definition = line.slice(0, separator).split(';');
    const propertyName = String(definition.shift() || '').split('.').pop().toUpperCase();
    if (!propertyName) return null;
    const parameters = {};
    definition.forEach(parameter => {
        const equals = parameter.indexOf('=');
        if (equals <= 0) return;
        const name = parameter.slice(0, equals).trim().toUpperCase();
        let value = parameter.slice(equals + 1).trim();
        if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
            value = value.slice(1, -1);
        }
        parameters[name] = value;
    });
    return {
        name: propertyName,
        parameters,
        value: line.slice(separator + 1)
    };
}

function unescapeIcsText(value) {
    return String(value || '')
        .replace(/\\[nN]/g, '\n')
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\\\/g, '\\');
}

function collectIcsEventProperties(eventLines) {
    const properties = {};
    let nestedDepth = 0;
    for (let index = 1; index < eventLines.length - 1; index++) {
        const line = eventLines[index];
        const upperLine = line.trim().toUpperCase();
        if (upperLine.startsWith('BEGIN:')) {
            nestedDepth++;
            continue;
        }
        if (upperLine.startsWith('END:')) {
            nestedDepth = Math.max(0, nestedDepth - 1);
            continue;
        }
        if (nestedDepth > 0) continue;
        const property = parseIcsProperty(line);
        if (!property) continue;
        if (!properties[property.name]) properties[property.name] = [];
        properties[property.name].push(property);
    }
    return properties;
}

function normalizeIcsTimezone(value) {
    let timezone = String(value || '').trim();
    if (!timezone) return '';
    const mappings = {
        'GMT Standard Time': 'Europe/London',
        'W. Europe Standard Time': 'Europe/Berlin',
        'Central Europe Standard Time': 'Europe/Budapest',
        'Romance Standard Time': 'Europe/Paris',
        'Central European Standard Time': 'Europe/Warsaw',
        'GTB Standard Time': 'Europe/Bucharest',
        'FLE Standard Time': 'Europe/Kyiv',
        'Turkey Standard Time': 'Europe/Istanbul',
        'Russian Standard Time': 'Europe/Moscow',
        'Eastern Standard Time': 'America/New_York',
        'Central Standard Time': 'America/Chicago',
        'Mountain Standard Time': 'America/Denver',
        'Pacific Standard Time': 'America/Los_Angeles',
        'Tokyo Standard Time': 'Asia/Tokyo',
        'China Standard Time': 'Asia/Shanghai',
        'India Standard Time': 'Asia/Kolkata',
        'AUS Eastern Standard Time': 'Australia/Sydney',
        'New Zealand Standard Time': 'Pacific/Auckland'
    };
    timezone = mappings[timezone] || timezone;
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(new Date());
        return timezone;
    } catch (error) {
        const ianaMatch = timezone.match(/([A-Za-z_+-]+\/[A-Za-z0-9_+./-]+)$/);
        if (!ianaMatch) return '';
        try {
            new Intl.DateTimeFormat('en-US', { timeZone: ianaMatch[1] }).format(new Date());
            return ianaMatch[1];
        } catch (nestedError) {
            return '';
        }
    }
}

function datePartsInTimeZone(date, timezone) {
    const values = {};
    new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date).forEach(part => {
        if (part.type !== 'literal') values[part.type] = Number(part.value);
    });
    return values;
}

function dateFromIcsTimezone(parts, timezone) {
    const target = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    let timestamp = target;
    for (let attempt = 0; attempt < 3; attempt++) {
        const observed = datePartsInTimeZone(new Date(timestamp), timezone);
        const observedTimestamp = Date.UTC(
            observed.year,
            observed.month - 1,
            observed.day,
            observed.hour,
            observed.minute,
            observed.second
        );
        const adjustment = target - observedTimestamp;
        timestamp += adjustment;
        if (adjustment === 0) break;
    }
    return new Date(timestamp);
}

function validIcsDateParts(parts) {
    const value = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second));
    return value.getUTCFullYear() === parts.year
        && value.getUTCMonth() === parts.month - 1
        && value.getUTCDate() === parts.day
        && value.getUTCHours() === parts.hour
        && value.getUTCMinutes() === parts.minute
        && value.getUTCSeconds() === parts.second;
}

function parseIcsDateProperty(property) {
    if (!property) return null;
    const value = String(property.value || '').trim();
    const dateOnly = property.parameters.VALUE?.toUpperCase() === 'DATE' || /^\d{8}$/.test(value);
    if (dateOnly) {
        const match = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
        if (!match) return null;
        const parts = {
            year: Number(match[1]),
            month: Number(match[2]),
            day: Number(match[3]),
            hour: 0,
            minute: 0,
            second: 0
        };
        if (!validIcsDateParts(parts)) return null;
        return {
            date: new Date(parts.year, parts.month - 1, parts.day),
            allDay: true,
            timezone: ''
        };
    }

    const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(value);
    if (!match) return null;
    const parts = {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
        hour: Number(match[4]),
        minute: Number(match[5]),
        second: Number(match[6] || 0)
    };
    if (!validIcsDateParts(parts)) return null;

    if (match[7]) {
        return {
            date: new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)),
            allDay: false,
            timezone: 'UTC'
        };
    }

    const timezone = normalizeIcsTimezone(property.parameters.TZID || '');
    return {
        date: timezone
            ? dateFromIcsTimezone(parts, timezone)
            : new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second),
        allDay: false,
        timezone
    };
}

function parseIcsDuration(value) {
    const match = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i.exec(String(value || '').trim());
    if (!match) return 0;
    const seconds = (Number(match[1] || 0) * 7 * 86400)
        + (Number(match[2] || 0) * 86400)
        + (Number(match[3] || 0) * 3600)
        + (Number(match[4] || 0) * 60)
        + Number(match[5] || 0);
    return seconds * 1000;
}

function parseIcsTriggerMinutes(property) {
    if (!property || String(property.parameters.RELATED || 'START').toUpperCase() !== 'START') return null;
    const value = String(property.value || '').trim().toUpperCase();
    if (!value.startsWith('-')) return null;
    const duration = parseIcsDuration(value.slice(1));
    if (duration < 0 || duration > 40320 * 60 * 1000 || duration % 60000 !== 0) return null;
    return duration / 60000;
}

function parseIcsReminder(eventLines) {
    const reminders = [];
    let inAlarm = false;
    for (const line of eventLines) {
        const upperLine = line.trim().toUpperCase();
        if (upperLine === 'BEGIN:VALARM') {
            inAlarm = true;
            continue;
        }
        if (upperLine === 'END:VALARM') {
            inAlarm = false;
            continue;
        }
        if (!inAlarm) continue;
        const property = parseIcsProperty(line);
        if (property?.name !== 'TRIGGER') continue;
        const minutes = parseIcsTriggerMinutes(property);
        if (minutes !== null && !reminders.includes(minutes)) reminders.push(minutes);
    }
    reminders.sort((left, right) => right - left);
    if (reminders.length === 0) {
        return { mode: 'none', minutesBeforeStart: null, reminders: [], editable: true };
    }
    if (reminders.length === 1) {
        return {
            mode: 'custom',
            minutesBeforeStart: reminders[0],
            reminders: [{ minutesBeforeStart: reminders[0] }],
            editable: true
        };
    }
    return {
        mode: 'multiple',
        minutesBeforeStart: null,
        reminders: reminders.slice(0, 5).map(minutesBeforeStart => ({ minutesBeforeStart })),
        editable: true
    };
}

function extractHttpUrl(value) {
    const match = String(value || '').match(/https?:\/\/[^\s<>"']+/i);
    return match ? match[0].replace(/[),.;]+$/, '') : '';
}

function conferenceUrlFromIcs(properties, description, location) {
    const propertyNames = Object.keys(properties);
    const preferredNames = propertyNames.filter(name => /(?:CONFERENCE|MEETING|JOIN)/i.test(name));
    const genericNames = propertyNames.filter(name => name === 'URL');
    for (const name of [...preferredNames, ...genericNames]) {
        for (const property of properties[name]) {
            const url = extractHttpUrl(unescapeIcsText(property.value));
            if (url) return url;
        }
    }
    return extractHttpUrl(description) || extractHttpUrl(location);
}

function appendConferenceUrl(description, conferenceUrl) {
    const value = String(description || '').trim();
    if (!conferenceUrl || value.includes(conferenceUrl)) return value.slice(0, 5000);
    const separator = value ? '\n\n' : '';
    const available = Math.max(0, 5000 - separator.length - conferenceUrl.length);
    return value.slice(0, available).trimEnd() + separator + conferenceUrl;
}

function parseSingleIcsEvent(value) {
    const lines = unfoldIcsLines(value);
    if (!lines.some(line => line.trim().toUpperCase() === 'BEGIN:VCALENDAR')) {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }
    if (lines.some(line => line.trim().toUpperCase() === 'METHOD:CANCEL')) {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }

    const eventBlocks = [];
    let eventStartIndex = -1;
    lines.forEach((line, index) => {
        const upperLine = line.trim().toUpperCase();
        if (upperLine === 'BEGIN:VEVENT') {
            if (eventStartIndex !== -1) {
                throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
            }
            eventStartIndex = index;
        } else if (upperLine === 'END:VEVENT' && eventStartIndex !== -1) {
            eventBlocks.push(lines.slice(eventStartIndex, index + 1));
            eventStartIndex = -1;
        }
    });
    if (eventStartIndex !== -1 || eventBlocks.length === 0) {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }
    if (eventBlocks.length > 1) {
        throw new Error(icsImportText('This ICS file contains multiple events.'));
    }

    const eventLines = eventBlocks[0];
    const properties = collectIcsEventProperties(eventLines);
    if ((properties.RRULE?.length || 0) > 0 || (properties.RDATE?.length || 0) > 0) {
        throw new Error(icsImportText('Recurring ICS invitations cannot be imported as a single event.'));
    }
    const rawStatus = String(properties.STATUS?.[0]?.value || '').trim().toUpperCase();
    const status = normalizedEventStatus(rawStatus);
    if (rawStatus !== '' && status === '') {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }
    if (status === 'CANCELLED') {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }
    const rawTransparency = String(properties.TRANSP?.[0]?.value || '').trim().toUpperCase();
    const parsedTransparency = normalizedEventTransparency(rawTransparency, '');
    if (rawTransparency !== '' && parsedTransparency === '') {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }
    const transparency = parsedTransparency || 'OPAQUE';

    const start = parseIcsDateProperty(properties.DTSTART?.[0]);
    if (!start) {
        throw new Error(icsImportText('The selected file is not a valid single-event ICS file.'));
    }
    let end = parseIcsDateProperty(properties.DTEND?.[0]);
    if (end && end.allDay !== start.allDay) end = null;
    if (!end) {
        const duration = parseIcsDuration(properties.DURATION?.[0]?.value || '');
        end = {
            date: new Date(start.date.getTime() + (duration || (start.allDay ? 86400000 : 3600000))),
            allDay: start.allDay,
            timezone: start.timezone
        };
    }
    if (end.date <= start.date) {
        end.date = new Date(start.date.getTime() + (start.allDay ? 86400000 : 3600000));
    }

    const summary = unescapeIcsText(properties.SUMMARY?.[0]?.value || '').trim();
    const location = unescapeIcsText(properties.LOCATION?.[0]?.value || '').trim();
    const description = unescapeIcsText(properties.DESCRIPTION?.[0]?.value || '').trim();
    const conferenceUrl = conferenceUrlFromIcs(properties, description, location);
    return {
        summary: (summary || icsImportText('Untitled event')).slice(0, 250),
        location: location.slice(0, 500),
        description: appendConferenceUrl(description, conferenceUrl),
        allDay: start.allDay,
        start: start.date,
        end: end.date,
        timezone: start.timezone || end.timezone || '',
        status,
        transparency,
        reminder: parseIcsReminder(eventLines)
    };
}

function applyImportedIcsEvent(importedEvent) {
    if (selectedEvent !== null) return;
    importedIcsTimezone = importedEvent.timezone || '';
    document.getElementById('event-summary').value = importedEvent.summary;
    document.getElementById('event-location').value = importedEvent.location;
    document.getElementById('event-description').value = importedEvent.description;
    document.getElementById('event-all-day').checked = importedEvent.allDay;
    eventTask.checked = false;
    eventTaskCompleted.checked = false;
    eventTaskRollForwardScope.value = 'occurrence';
    eventStatusInput.value = normalizedEventStatus(importedEvent.status, 'CONFIRMED');
    eventAvailabilityInput.value = normalizedEventTransparency(importedEvent.transparency);
    eventStatusEdited = normalizedEventStatus(importedEvent.status) !== '';
    eventAvailabilityEdited = true;
    resetAnniversaryEditor();
    setDateInputs(importedEvent.start, importedEvent.end, importedEvent.allDay, importedEvent.allDay);
    resetRecurrenceEditor(importedEvent.start);
    loadReminderEditor({ reminder: importedEvent.reminder });
    updateRecurrenceAvailability();
    updateTaskControls();
    updateAnniversaryControls();
    updateReminderControls();
    updateEventStateControls();
}

async function importIcsFile(file) {
    if (!file || selectedEvent !== null) return;
    if (file.size <= 0 || file.size > icsImportMaximumBytes) {
        throw new Error(icsImportText(file.size > icsImportMaximumBytes
            ? 'The ICS file is too large.'
            : 'The selected file is not a valid single-event ICS file.'));
    }
    const content = typeof file.text === 'function'
        ? await file.text()
        : await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error(icsImportText('The selected file is not a valid single-event ICS file.')));
            reader.readAsText(file);
        });
    applyImportedIcsEvent(parseSingleIcsEvent(content));
}

function openNewEvent(preferredDay = null) {
    const writable = calendarState.calendars.filter(calendar => calendar.canWrite);
    if (!writable.length) return;
    beginAgendaScrollWorkflow('create');
    selectedEvent = null;
    importedIcsTimezone = '';
    icsImportFile.value = '';
    icsImportFile.disabled = !calendarCanImportIcsFile;
    icsImportButton.classList.toggle('hidden', !calendarCanImportIcsFile);
    populateCalendarSelect(writable, writable[0].instanceId);
    document.getElementById('dialog-title').textContent = t('Create event');
    document.getElementById('event-summary').value = '';
    document.getElementById('event-location').value = '';
    document.getElementById('event-description').value = '';
    document.getElementById('event-all-day').checked = false;
    eventTask.checked = false;
    eventTaskCompleted.checked = false;
    eventTaskRollForwardScope.value = 'occurrence';
    document.getElementById('event-buffers-enabled').checked = false;
    document.getElementById('event-buffer-before').checked = false;
    document.getElementById('event-buffer-after').checked = false;
    document.getElementById('event-buffer-mode').value = 'independent';
    document.getElementById('event-buffer-storage').value = 'provider';
    document.getElementById('event-buffer-before-title').value = t('Arrival');
    document.getElementById('event-buffer-after-title').value = t('Departure');
    resetEventStateEditor();
    resetAnniversaryEditor();
    let start;
    if (preferredDay instanceof Date && !Number.isNaN(preferredDay.getTime())) {
        start = startOfDay(preferredDay);
        const today = startOfDay(new Date());
        if (dayKey(start) === dayKey(today)) {
            start = new Date();
            start.setMinutes(0, 0, 0);
            start.setHours(start.getHours() + 1);
            if (dayKey(start) !== dayKey(today)) {
                start = new Date();
                start.setSeconds(0, 0);
            }
        } else {
            start.setHours(9, 0, 0, 0);
        }
    } else {
        start = new Date(Math.max(Date.now(), cursorDate.getTime()));
        start.setMinutes(0, 0, 0);
        start.setHours(start.getHours() + 1);
    }
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    setDateInputs(start, end, false);

    eventRecurrenceFrequency.value = 'none';
    eventRecurrenceOptions.classList.add('hidden');
    eventReminderMode.value = 'none';
    clearExtraReminderEntries();
    setDialogEditable(false);
    document.getElementById('dialog-note').classList.add('hidden');
    updateDialogColor();
    updateSaveButtonLabel();
    setEventDialogLoading('create');
    showEventDialog();

    deferEventDialogSetup(() => {
        resetRecurrenceEditor(start);
        resetReminderEditor();
        setEventDialogLoading();
        setDialogEditable(true);
        updateDialogColor();
        updateSaveButtonLabel();
    });
}

function hasAttachmentTransferBridge() {
    return Boolean(calendarRuntimeEndpoint(calendarRuntime) && calendarRuntime?.token);
}

/**
 * Resolves the server-owned hook path for regular HTTP documents and for the
 * data: documents used when IPSView HTML is embedded in a Symcon tile.
 *
 * A relative URL has no usable base inside a data: document. The embedding
 * Symcon page is still reported as document.referrer, so its origin is the
 * correct and configuration-free base for the same-server hook. Standalone
 * IPSView clients route root-relative hook URLs through their configured
 * Symcon connection, so preserve the original endpoint as the final fallback.
 */
function calendarRuntimeEndpoint(runtime) {
    const endpoint = String(runtime?.endpoint || '').trim();
    if (!endpoint) return '';

    const bases = [];
    if (['http:', 'https:'].includes(window.location.protocol)) {
        bases.push(window.location.href);
    }
    if (/^https?:\/\//i.test(String(document.referrer || ''))) {
        bases.push(document.referrer);
    }
    try {
        Array.from(window.location.ancestorOrigins || []).forEach(origin => {
            if (/^https?:\/\//i.test(String(origin || ''))) bases.push(`${origin}/`);
        });
    } catch (_) {
        // Some embedded WebViews do not expose ancestorOrigins.
    }

    try {
        const absolute = new URL(endpoint);
        return ['http:', 'https:'].includes(absolute.protocol) ? absolute.href : '';
    } catch (_) {
        // Resolve the expected root-relative hook against a trusted page context below.
    }
    for (const base of bases) {
        try {
            const resolved = new URL(endpoint, base);
            if (['http:', 'https:'].includes(resolved.protocol)) return resolved.href;
        } catch (_) {
            // Try the next browser-provided embedding context.
        }
    }
    return endpoint.startsWith('/') ? endpoint : '';
}

function providerAttachmentSelector(event, calendar) {
    if (!event || event.localBuffer || !calendar || calendar.canReadProviderAttachments !== true) return null;
    if (String(event.sourceType || '').trim().toLowerCase() === 'microsoft-todo') {
        const taskId = String(event.taskId || '').trim();
        const taskListId = String(event.taskListId || '').trim();
        return taskId && taskListId
            ? {sourceType: 'microsoft-todo', taskId, taskListId}
            : null;
    }

    const selectorType = String(calendar.attachmentSelectorType || '').trim().toLowerCase();
    if (selectorType === 'event-reference') {
        const eventReference = String(event.eventReference || '').trim();
        return eventReference ? {eventReference} : null;
    }
    if (selectorType === 'icalendar') {
        const uid = String(event.uid || '').trim();
        if (!uid) return null;
        const recurrenceId = String(event.recurrenceId || '').trim();
        return recurrenceId ? {uid, recurrenceId} : {uid};
    }
    return null;
}

function localAttachmentSelector(event, calendar) {
    if (!event || event.localBuffer || !calendar || calendar.canReadLocalAttachments !== true) return null;
    if (calendar.attachmentLocalOwnerType === 'google') {
        const eventReference = String(event.eventReference || '').trim();
        return eventReference && eventReference.length <= 8192 ? {eventReference} : null;
    }
    const uid = String(event.uid || '').trim();
    const startTimestamp = Number(event.startTimestamp);
    const endTimestamp = Number(event.endTimestamp);
    if (!uid || uid.length > 8192 || !Number.isInteger(startTimestamp) || !Number.isInteger(endTimestamp)
        || startTimestamp <= 0 || endTimestamp <= startTimestamp || endTimestamp - startTimestamp > 7 * 86400) {
        return null;
    }
    const selector = {uid, startTimestamp, endTimestamp};
    for (const key of ['recurrenceId', 'originalStart']) {
        const value = String(event[key] || '').trim();
        if (value.length > 128) return null;
        if (value) selector[key] = value;
    }
    return selector;
}

function attachmentTransferValue(event, operation, data = {}) {
    const calendar = calendarEntryByInstanceId(event?.calendarInstanceId);
    const selector = providerAttachmentSelector(event, calendar);
    if (!calendar || !selector) return null;
    return {
        calendarId: Number(calendar.instanceId),
        operation,
        destination: 'provider',
        selector,
        data
    };
}

function providerAttachmentUploadValue(event, data = {}) {
    const calendar = calendarEntryByInstanceId(event?.calendarInstanceId);
    if (!calendar || calendar.canManageProviderAttachments !== true) return null;
    if (calendar.attachmentSelectorType === 'icalendar'
        && String(event?.recurrenceType || '').toLowerCase() === 'occurrence') return null;
    return attachmentTransferValue(event, 'upload', data);
}

function providerAttachmentDeleteValue(event, file) {
    const calendar = calendarEntryByInstanceId(event?.calendarInstanceId);
    if (!calendar || calendar.canManageProviderAttachments !== true || file?.destination !== 'provider'
        || file.isInline === true || String(file.id || '').startsWith('body-reference-')
        || !['file', 'embedded', 'reference', 'item'].includes(file.kind)) return null;
    if (calendar.attachmentSelectorType === 'icalendar'
        && String(event?.recurrenceType || '').toLowerCase() === 'occurrence') return null;
    return attachmentTransferValue(event, 'delete', {id: file.id});
}

function localAttachmentTransferValue(event, operation, data = {}) {
    const calendar = calendarEntryByInstanceId(event?.calendarInstanceId);
    const selector = localAttachmentSelector(event, calendar);
    if (!calendar || !selector
        || (['upload', 'delete'].includes(operation) && calendar.canManageLocalAttachments !== true)) return null;
    return {
        calendarId: Number(calendar.instanceId),
        operation,
        destination: 'local',
        selector,
        data
    };
}

function selectedAttachmentTransferValue(event, operation, data = {}) {
    return localAttachmentTransferValue(event, operation, data)
        || attachmentTransferValue(event, operation, data);
}

async function attachmentTransferRequest(value, binary = false) {
    const endpoint = calendarRuntimeEndpoint(calendarRuntime);
    if (!endpoint || !calendarRuntime?.token || !value) {
        throw new Error(t('Attachment transfer failed.'));
    }
    const body = new URLSearchParams();
    body.set('token', String(calendarRuntime.token));
    body.set('clientContractVersion', String(calendarClientContractVersion));
    body.set('action', 'TransferAttachment');
    body.set('value', JSON.stringify(value));
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'},
        body: body.toString(),
        cache: 'no-store',
        credentials: 'same-origin'
    });
    if (!response.ok) {
        throw new Error(t('Attachment transfer failed.'));
    }
    if (binary) return response;
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || payload.Error) {
        throw new Error(t('Attachment transfer failed.'));
    }
    return payload;
}

function setAttachmentDetailsStatus(message, error = false) {
    eventAttachmentsStatus.textContent = message;
    eventAttachmentsStatus.classList.toggle('hidden', message === '');
    eventAttachmentsStatus.classList.toggle('error', error);
}

function resetAttachmentDetails(event = null) {
    attachmentDetailsRevision++;
    eventAttachmentsList.replaceChildren();
    eventAttachmentsList.classList.add('hidden');
    setAttachmentDetailsStatus('');
    eventAttachmentsLoadButton.disabled = false;
    eventAttachmentsLoadButton.textContent = t('Show attachments');
    eventAttachmentsAddButton.disabled = false;
    eventAttachmentsFileInput.value = '';
    const value = selectedAttachmentTransferValue(event, 'list');
    const localUploadAvailable = localAttachmentTransferValue(event, 'upload') !== null;
    const providerUploadAvailable = providerAttachmentUploadValue(event) !== null;
    eventAttachmentsAddButton.classList.toggle('hidden', !localUploadAvailable && !providerUploadAvailable);
    eventAttachmentsAddButton.textContent = t(localUploadAvailable ? 'Save file on Symcon' : 'Upload to provider');
    eventAttachmentsLocalNote.classList.toggle('hidden', !localUploadAvailable);
    eventAttachmentsProviderNote.classList.toggle('hidden', !providerUploadAvailable);
    eventAttachments.classList.toggle('hidden', !hasAttachmentTransferBridge() || value === null);
}

function attachmentFileSize(size) {
    if (!Number.isInteger(size) || size < 0) return '';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function attachmentKindText(file) {
    if (file.destination === 'local') return t('Local attachment');
    if (file.kind === 'reference') return t('External reference');
    if (file.kind === 'item') return t('Attached item');
    if (file.kind === 'unsupported') return t('Unsupported attachment');
    return t('Provider attachment');
}

function normalizedAttachmentMetadata(file, referenceProvider = '') {
    if (!file || typeof file !== 'object') return null;
    const id = String(file.id || '');
    const name = String(file.name || '');
    const kind = String(file.kind || '').toLowerCase();
    const size = file.size === null ? null : Number(file.size);
    if (!id || id.length > 2048 || !name || name.length > 1024
        || !['file', 'embedded', 'reference', 'item', 'unsupported'].includes(kind)
        || (size !== null && (!Number.isInteger(size) || size < 0))) return null;
    const url = kind === 'reference'
        ? (referenceProvider === 'google' ? trustedGoogleAttachmentUrl(file.url) : trustedMicrosoftReferenceUrl(file.url))
        : '';
    return {id, name, kind, size, url, destination: 'provider', referenceProvider,
        isInline: file.isInline === true};
}

function normalizedLocalAttachmentMetadata(file) {
    if (!file || typeof file !== 'object') return null;
    const id = String(file.id || '');
    const name = String(file.name || '');
    const revision = String(file.revision || '');
    const size = Number(file.size);
    if (!/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{64}$/.test(revision)
        || !name || name.length > 1024 || !Number.isInteger(size) || size < 0
        || size > localAttachmentMaximumUploadBytes) return null;
    return {id, name, revision, size, kind: 'file', destination: 'local'};
}

function trustedMicrosoftReferenceUrl(value) {
    const raw = String(value || '').trim();
    if (!raw || raw.length > 2048) return '';
    try {
        const url = new URL(raw);
        const host = url.hostname.toLowerCase().replace(/\.$/, '');
        const trustedHost = host === '1drv.ms'
            || host === 'onedrive.live.com'
            || host.endsWith('.sharepoint.com');
        if (url.protocol !== 'https:' || !trustedHost || url.username || url.password
            || (url.port && url.port !== '443')) return '';
        return url.href;
    } catch (_) {
        return '';
    }
}

function trustedGoogleAttachmentUrl(value) {
    const raw = String(value || '').trim();
    if (!raw || raw.length > 2048 || /[\\\u0000-\u001f\u007f]/.test(raw)) return '';
    try {
        const url = new URL(raw);
        const host = url.hostname.toLowerCase().replace(/\.$/, '');
        if (url.protocol !== 'https:' || !['drive.google.com', 'docs.google.com'].includes(host)
            || url.username || url.password || (url.port && url.port !== '443')) return '';
        return url.href;
    } catch (_) {
        return '';
    }
}

function safeAttachmentDownloadName(value) {
    const name = String(value || '').replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '_').trim().replace(/[. ]+$/g, '');
    return name && name.length <= 1024 ? name : 'attachment.bin';
}

function attachmentResponseName(response, fallback) {
    const disposition = String(response.headers.get('Content-Disposition') || '');
    const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1] || '';
    if (encoded) {
        try { return safeAttachmentDownloadName(decodeURIComponent(encoded)); } catch (_) { /* use fallback */ }
    }
    return safeAttachmentDownloadName(fallback);
}

async function downloadAttachment(event, file, button, revision) {
    if (revision !== attachmentDetailsRevision) return;
    const value = file.destination === 'local'
        ? localAttachmentTransferValue(event, 'download', {id: file.id})
        : attachmentTransferValue(event, 'download', {id: file.id});
    if (!value) return;
    button.disabled = true;
    try {
        let saveHandle = null;
        if (typeof window.showSaveFilePicker === 'function') {
            setAttachmentDetailsStatus(t('Choose a save location…'));
            try {
                // The picker must open from the click, before any network await.
                saveHandle = await window.showSaveFilePicker({suggestedName: safeAttachmentDownloadName(file.name)});
            } catch (error) {
                if (error?.name === 'AbortError') {
                    setAttachmentDetailsStatus('');
                    return;
                }
                if (!['SecurityError', 'NotSupportedError'].includes(error?.name)) throw error;
                // An embedded or HTTP client may expose the method but forbid its use.
            }
        }
        if (revision !== attachmentDetailsRevision) return;
        setAttachmentDetailsStatus(t('Downloading attachment…'));
        const response = await attachmentTransferRequest(value, true);
        const declaredSize = Number(response.headers.get('Content-Length') || 0);
        if (declaredSize > providerAttachmentMaximumDownloadBytes) throw new Error();
        const blob = await response.blob();
        if (blob.size > providerAttachmentMaximumDownloadBytes || revision !== attachmentDetailsRevision) return;
        if (saveHandle) {
            let writable = null;
            try {
                writable = await saveHandle.createWritable();
                await writable.write(blob);
                await writable.close();
            } catch (error) {
                try { await writable?.abort(); } catch (_) { /* preserve the original failure */ }
                throw error;
            }
            if (revision === attachmentDetailsRevision) {
                setAttachmentDetailsStatus(t('Attachment saved to the selected location.'));
            }
            return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.destination === 'local'
            ? safeAttachmentDownloadName(file.name)
            : attachmentResponseName(response, file.name);
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setAttachmentDetailsStatus(t('Download started. If no save dialog appears, check the app or browser download folder or downloads list.'));
    } catch (_) {
        if (revision === attachmentDetailsRevision) {
            setAttachmentDetailsStatus(t('The attachment could not be downloaded.'), true);
        }
    } finally {
        if (revision === attachmentDetailsRevision) button.disabled = false;
    }
}

function requestLocalAttachmentDelete(event, file, revision) {
    const value = file.destination === 'local'
        ? localAttachmentTransferValue(event, 'delete', {id: file.id, revision: file.revision})
        : providerAttachmentDeleteValue(event, file);
    if (revision !== attachmentDetailsRevision || !value) return;
    pendingAttachmentDelete = {event, file, revision};
    document.getElementById('attachment-delete-confirm-summary').textContent = file.name;
    document.getElementById('attachment-delete-confirm-question').textContent = t(file.destination === 'local'
        ? 'Do you really want to delete this attachment?'
        : 'Remove this attachment from the event at the provider? This cannot be undone.');
    attachmentDeleteConfirmButton.disabled = false;
    attachmentDeleteConfirmDialog.showModal();
}

async function confirmAttachmentDelete() {
    const pending = pendingAttachmentDelete;
    if (!pending || pending.revision !== attachmentDetailsRevision) {
        attachmentDeleteConfirmDialog.close();
        return;
    }
    const value = pending.file.destination === 'local'
        ? localAttachmentTransferValue(pending.event, 'delete', {
            id: pending.file.id, revision: pending.file.revision
        })
        : providerAttachmentDeleteValue(pending.event, pending.file);
    if (!value) {
        attachmentDeleteConfirmDialog.close();
        return;
    }
    attachmentDeleteConfirmButton.disabled = true;
    setAttachmentDetailsStatus(t('Deleting attachment…'));
    try {
        const response = await attachmentTransferRequest(value);
        if (pending.revision !== attachmentDetailsRevision) return;
        attachmentDeleteConfirmDialog.close();
        if (response?.result?.pendingVerification === true) {
            setAttachmentDetailsStatus(t('Provider accepted the deletion. Waiting for the attachment list to update…'));
            await new Promise(resolve => window.setTimeout(resolve, 4000));
            if (pending.revision !== attachmentDetailsRevision) return;
        }
        await loadSelectedEventAttachments();
        if (response?.result?.pendingVerification === true && selectedEvent === pending.event && eventDetailsDialog.open) {
            setAttachmentDetailsStatus(t('Provider accepted the deletion. If the file is still visible, refresh the list later.'));
        }
    } catch (_) {
        if (pending.revision === attachmentDetailsRevision) {
            attachmentDeleteConfirmDialog.close();
            await loadSelectedEventAttachments();
            if (selectedEvent === pending.event && eventDetailsDialog.open) {
                setAttachmentDetailsStatus(t('The deletion result could not be confirmed. Check the refreshed list before retrying.'), true);
            }
        }
    } finally {
        attachmentDeleteConfirmButton.disabled = false;
    }
}

function renderAttachments(event, files, revision) {
    eventAttachmentsList.replaceChildren();
    files.forEach(file => {
        const item = element('li', 'event-attachment-item');
        const text = element('div', 'event-attachment-text');
        const name = element('span', 'event-attachment-name');
        name.textContent = file.name;
        const meta = element('span', 'event-attachment-meta');
        const parts = [attachmentKindText(file)];
        const size = attachmentFileSize(file.size);
        if (size) parts.push(size);
        text.append(name, meta);
        item.append(text);
        const downloadable = ['file', 'embedded'].includes(file.kind)
            && (file.size === null || file.size <= providerAttachmentMaximumDownloadBytes);
        if (downloadable) {
            const button = element('button', 'secondary-button');
            button.type = 'button';
            button.textContent = t('Download');
            button.setAttribute('aria-label', `${t('Download')}: ${file.name}`);
            button.addEventListener('click', () => void downloadAttachment(event, file, button, revision));
            item.append(button);
        } else if (file.kind === 'reference' && file.url) {
            if (calendarVisualization.mode === 'ipsview') {
                const button = element('button', 'secondary-button');
                button.type = 'button';
                button.textContent = t('Copy link');
                button.setAttribute('aria-label', `${t('Copy link')}: ${file.name}`);
                button.addEventListener('click', () => void copyExternalLink(file.url, event));
                item.append(button);
            } else {
                const link = element('a', 'secondary-button');
                link.href = file.url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                const label = t(file.referenceProvider === 'google' ? 'Open in Google' : 'Open in provider');
                link.textContent = label;
                link.setAttribute('aria-label', `${label}: ${file.name}`);
                item.append(link);
            }
        } else {
            parts.push(file.size !== null && file.size > providerAttachmentMaximumDownloadBytes
                ? t('Too large to download')
                : t('Download unavailable'));
        }
        if ((file.destination === 'local'
            && localAttachmentTransferValue(event, 'delete', {id: file.id, revision: file.revision}))
            || providerAttachmentDeleteValue(event, file)) {
            const deleteButton = element('button', 'danger-button');
            deleteButton.type = 'button';
            deleteButton.textContent = t('Delete');
            deleteButton.setAttribute('aria-label', `${t('Delete attachment')}: ${file.name}`);
            deleteButton.addEventListener('click', () => requestLocalAttachmentDelete(event, file, revision));
            item.append(deleteButton);
        }
        meta.textContent = parts.join(' · ');
        eventAttachmentsList.append(item);
    });
    eventAttachmentsList.classList.toggle('hidden', files.length === 0);
}

async function loadSelectedEventAttachments() {
    const event = selectedEvent;
    const localValue = localAttachmentTransferValue(event, 'list');
    const providerValue = attachmentTransferValue(event, 'list');
    if (!event || (!localValue && !providerValue)) return;
    const revision = ++attachmentDetailsRevision;
    eventAttachmentsLoadButton.disabled = true;
    eventAttachmentsLoadButton.textContent = t('Refresh attachments');
    setAttachmentDetailsStatus(t('Loading attachments…'));
    eventAttachmentsList.replaceChildren();
    eventAttachmentsList.classList.add('hidden');
    try {
        const responses = await Promise.allSettled([localValue, providerValue]
            .filter(value => value !== null).map(value => attachmentTransferRequest(value)));
        if (revision !== attachmentDetailsRevision) return;
        const calendar = calendarEntryByInstanceId(event.calendarInstanceId);
        const values = [localValue, providerValue].filter(value => value !== null);
        const failures = responses.filter(response => response.status === 'rejected').length;
        if (failures === responses.length) throw new Error();
        const files = responses.flatMap((response, index) => {
            if (response.status === 'rejected') return [];
            const payload = response.value;
            if (!Array.isArray(payload.result) || payload.result.length > 100) throw new Error();
            const normalize = values[index].destination === 'local'
                ? normalizedLocalAttachmentMetadata
                : file => normalizedAttachmentMetadata(file, calendar?.attachmentReferenceProvider || '');
            return payload.result.map(normalize);
        });
        if (files.some(file => file === null)) throw new Error();
        renderAttachments(event, files, revision);
        setAttachmentDetailsStatus(failures > 0 ? t('Some attachments could not be loaded.')
            : (files.length === 0 ? t('No attachments') : ''), failures > 0);
        return true;
    } catch (_) {
        if (revision === attachmentDetailsRevision) {
            setAttachmentDetailsStatus(t('Attachments could not be loaded.'), true);
        }
        return false;
    } finally {
        if (revision === attachmentDetailsRevision) eventAttachmentsLoadButton.disabled = false;
    }
}

function localAttachmentRequestId() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
}

async function localAttachmentFileContent(file) {
    const buffer = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => resolve(reader.result), {once: true});
        reader.addEventListener('error', reject, {once: true});
        reader.addEventListener('abort', reject, {once: true});
        reader.readAsArrayBuffer(file);
    });
    if (!(buffer instanceof ArrayBuffer)) throw new Error();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 32768) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
    }
    return btoa(binary);
}

async function uploadSelectedAttachment() {
    const event = selectedEvent;
    const file = eventAttachmentsFileInput.files?.[0] || null;
    if (!event || !file) return;
    eventAttachmentsFileInput.value = '';
    const validName = /\.(txt|pdf|png|jpe?g)$/i.test(file.name)
        && file.name.length <= 180
        && !/[\\/:\u0000-\u001f\u007f]/.test(file.name);
    if (!validName || file.size <= 0 || file.size > localAttachmentMaximumUploadBytes) {
        setAttachmentDetailsStatus(t('Only TXT, PDF, PNG and JPEG files up to 2 MiB are allowed.'), true);
        return;
    }
    const revision = attachmentDetailsRevision;
    let refreshedAfterFailure = true;
    eventAttachmentsAddButton.disabled = true;
    setAttachmentDetailsStatus(t('Uploading attachment…'));
    try {
        const content = await localAttachmentFileContent(file);
        if (revision !== attachmentDetailsRevision) return;
        const value = localAttachmentTransferValue(event, 'upload', {
            name: file.name,
            content,
            requestId: localAttachmentRequestId()
        }) || providerAttachmentUploadValue(event, {name: file.name, content});
        if (!value) throw new Error();
        const uploadResponse = await attachmentTransferRequest(value);
        if (revision !== attachmentDetailsRevision) return;
        const pendingVerification = uploadResponse?.result?.pendingVerification === true;
        if (pendingVerification) {
            setAttachmentDetailsStatus(t('Provider accepted the upload. Waiting for the attachment list to update…'));
            await new Promise(resolve => window.setTimeout(resolve, 4000));
            if (revision !== attachmentDetailsRevision) return;
        }
        const refreshed = await loadSelectedEventAttachments();
        if (pendingVerification && refreshed && selectedEvent === event && eventDetailsDialog.open) {
            setAttachmentDetailsStatus(t('Provider accepted the upload. If the file is not visible yet, refresh the list later.'));
        }
    } catch (_) {
        if (revision === attachmentDetailsRevision) {
            refreshedAfterFailure = await loadSelectedEventAttachments();
            if (selectedEvent === event && eventDetailsDialog.open) {
                setAttachmentDetailsStatus(t('The upload result could not be confirmed. Check the refreshed list before retrying.'), true);
            }
        }
    } finally {
        if (selectedEvent === event && eventDetailsDialog.open) {
            eventAttachmentsAddButton.disabled = !refreshedAfterFailure;
        }
    }
}

function openEventDetails(event) {
    beginAgendaScrollWorkflow('details');
    selectedEvent = event;
    const editable = eventCanUpdate(event);
    const deletable = eventCanDelete(event);
    document.getElementById('details-dialog-title').textContent = t('Event details');
    document.getElementById('details-summary').textContent = eventDisplaySummary(event) || t('Untitled event');
    document.getElementById('details-calendar').textContent = event.calendarName || '';
    document.getElementById('details-color').style.setProperty('--dialog-accent-color', safeColor(event.calendarColor));

    const start = eventStart(event);
    const end = eventEnd(event);
    if (event.allDay) {
        const displayEnd = end > start ? addDays(end, -1) : start;
        document.getElementById('details-start').textContent = `${formatDetailDate(start)} · ${t('All day')}`;
        document.getElementById('details-end').textContent = formatDetailDate(displayEnd);
    } else {
        document.getElementById('details-start').textContent = formatDetailDateTime(start);
        document.getElementById('details-end').textContent = formatDetailDateTime(end);
    }

    setOptionalDetail('occasion', annualEventLabel(event));
    setOptionalDetail(
        'task-status',
        event.task
            ? t(event.taskCompleted ? 'Completed' : (event.taskRolledForward ? 'Continued from series' : 'Open'))
            : ''
    );
    setOptionalDetail('status', eventStatusDetailText(event));
    setOptionalDetail('availability', eventAvailabilityDetailText(event));
    setOptionalDetail('reminder', reminderDetailText(event));
    setOptionalDetail('location', event.location);
    setOptionalDetail('description', event.description);
    resetAttachmentDetails(event);
    document.getElementById('details-external-link-status').classList.add('hidden');
    const externalLinkInput = document.getElementById('details-external-link-input');
    externalLinkInput.value = '';
    externalLinkInput.classList.add('hidden');
    document.getElementById('details-provider-button').classList.toggle('hidden', providerEventUrl(event) === '');
    document.getElementById('details-edit-button').classList.toggle('hidden', !editable);
    document.getElementById('details-delete-button').classList.toggle('hidden', !deletable);
    const taskToggle = document.getElementById('details-task-toggle-button');
    taskToggle.textContent = t(event.taskCompleted ? 'Reopen task' : 'Mark completed');
    taskToggle.classList.toggle('hidden', !event.task || !eventCanUpdateOccurrence(event));

    const note = document.getElementById('details-note');
    const reason = eventReadOnlyReason(event);
    note.textContent = reason
        ? t(reason)
        : (event.localBuffer
            ? t('Stored only in Symcon; not sent to the calendar provider.')
            : (event.taskRolledForward ? t('This overdue task was continued from a series.') : ''));
    note.classList.toggle('hidden', note.textContent === '');
    eventDetailsDialog.showModal();
}

async function toggleSelectedTaskCompletion() {
    if (!selectedEvent?.task || !eventCanUpdateOccurrence(selectedEvent)) return;
    const button = document.getElementById('details-task-toggle-button');
    button.disabled = true;
    const value = {
        calendarInstanceId: Number(selectedEvent.calendarInstanceId),
        event: {
            uid: selectedEvent.uid,
            resourceUrl: selectedEvent.resourceUrl,
            etag: selectedEvent.etag,
            allDay: Boolean(selectedEvent.allDay),
            start: selectedEvent.start,
            end: selectedEvent.end,
            summary: selectedEvent.summary,
            taskFollowPlanned: Boolean(selectedEvent.taskFollowPlanned),
            taskRollForwardScope: taskRollForwardScope(selectedEvent),
            ...microsoftTodoIdentity(selectedEvent),
            ...recurrencePayload(selectedEvent),
            changes: {
                task: true,
                taskCompleted: !Boolean(selectedEvent.taskCompleted)
            }
        }
    };
    releaseAgendaScrollWorkflowAfterState();
    try {
        if (await sendAction('UpdateEvent', value)) {
            eventDetailsDialog.close();
        } else {
            cancelAgendaScrollWorkflowRelease();
        }
    } finally {
        button.disabled = false;
    }
}

function openPendingEventEditor(event, writeScope = '') {
    const scope = event.recurring ? (writeScope || event.writeScope || 'occurrence') : '';
    selectedEvent = { ...event, writeScope: scope };
    importedIcsTimezone = '';
    icsImportFile.value = '';
    icsImportButton.classList.add('hidden');

    const calendar = calendarEntryByInstanceId(selectedEvent.calendarInstanceId);
    populateCalendarSelect(calendar ? [calendar] : [], selectedEvent.calendarInstanceId);
    setCalendarSelectDisabled(true);
    document.getElementById('dialog-title').textContent = t(scope === 'series' ? 'Edit recurring event' : 'Edit event');
    document.getElementById('event-summary').value = editableEventSummary(selectedEvent);
    document.getElementById('event-location').value = selectedEvent.location || '';
    document.getElementById('event-description').value = selectedEvent.description || '';
    document.getElementById('event-all-day').checked = Boolean(selectedEvent.allDay);
    loadTaskEditor(selectedEvent);
    loadEventStateEditor(selectedEvent);
    loadAnniversaryEditor(selectedEvent);
    setDateInputs(
        eventStart(selectedEvent),
        eventEnd(selectedEvent),
        Boolean(selectedEvent.allDay),
        Boolean(selectedEvent.allDay)
    );
    setDialogEditable(false);
    document.getElementById('dialog-note').classList.add('hidden');
    updateDialogColor();
    updateSaveButtonLabel();
    setEventDialogLoading('provider');
    showEventDialog();
}

function requestEdit(sourceDialog) {
    if (!selectedEvent || !eventCanUpdate(selectedEvent)) return;
    const event = selectedEvent;
    const occurrenceAllowed = eventCanUpdateOccurrence(event);
    const followingAllowed = eventCanUpdateFollowing(event);
    const seriesAllowed = eventCanUpdateSeries(event);
    // Task appointments use their follow-up checkbox instead of the generic scope dialog.
    if (Boolean(event.task) || !eventIsRecurring(event) || (!followingAllowed && !seriesAllowed)) {
        beginAgendaScrollWorkflow('edit');
        sourceDialog?.close();
        void prepareEventEdit(event);
        return;
    }

    editScopeSourceDialog = sourceDialog;
    document.getElementById('edit-scope-occurrence-option').classList.toggle('hidden', !occurrenceAllowed);
    document.getElementById('edit-scope-following-option').classList.toggle('hidden', !followingAllowed);
    document.getElementById('edit-scope-series-option').classList.toggle('hidden', !seriesAllowed);
    const defaultValue = occurrenceAllowed ? 'occurrence' : (followingAllowed ? 'following' : 'series');
    editScopeDialog.querySelectorAll('input[name="edit-scope"]').forEach(input => {
        input.checked = input.value === defaultValue;
    });
    editScopeDialog.showModal();
}

async function confirmEditScope() {
    if (!selectedEvent || !eventCanUpdate(selectedEvent)) {
        editScopeDialog.close();
        return;
    }

    const event = selectedEvent;
    const sourceDialog = editScopeSourceDialog;
    const selected = editScopeDialog.querySelector('input[name="edit-scope"]:checked');
    const scope = ['following', 'series'].includes(selected?.value) ? selected.value : 'occurrence';
    editScopeConfirmButton.disabled = true;
    try {
        beginAgendaScrollWorkflow('edit');
        editScopeDialog.close();
        sourceDialog?.close();
        if (scope === 'occurrence') {
            await prepareEventEdit(event);
            return;
        }

        pendingSeriesEdit = {
            calendarInstanceId: Number(event.calendarInstanceId),
            seriesId: String(event.seriesId || ''),
            resourceUrl: String(event.resourceUrl || ''),
            occurrenceId: String(event.occurrenceId || ''),
            originalStart: String(event.originalStart || ''),
            writeScope: scope
        };
        if (!pendingSeriesEdit.calendarInstanceId || !pendingSeriesEdit.seriesId
            || (scope === 'following' && (!pendingSeriesEdit.occurrenceId || !pendingSeriesEdit.originalStart))) {
            pendingSeriesEdit = null;
            clearAgendaScrollWorkflow(true);
            return;
        }

        openPendingEventEditor(event, scope);
        if (!await sendAction('PrepareSeriesEdit', pendingSeriesEdit)) {
            cancelPendingProviderEditor();
            clearAgendaScrollWorkflow(true);
        }
    } finally {
        editScopeConfirmButton.disabled = false;
    }
}

async function prepareEventEdit(event) {
    const calendarInstanceId = Number(event?.calendarInstanceId || 0);
    const eventReference = String(event?.eventReference || '');
    const occurrenceId = String(event?.occurrenceId || '');
    const uid = String(event?.uid || '');
    const seriesId = String(event?.seriesId || '');
    const originalStart = String(event?.originalStart || '');
    const startTimestamp = Number(event?.startTimestamp)
        || Math.floor(eventStart(event).getTime() / 1000);
    const endTimestamp = Number(event?.endTimestamp)
        || Math.floor(eventEnd(event).getTime() / 1000);

    pendingEventEdit = {
        calendarInstanceId,
        eventReference,
        occurrenceId,
        uid,
        seriesId,
        originalStart
    };
    const request = {
        calendarInstanceId,
        event: {
            uid,
            resourceUrl: String(event?.resourceUrl || ''),
            eventReference,
            ...microsoftTodoIdentity(event),
            seriesId,
            occurrenceId,
            originalStart,
            recurrenceId: String(event?.recurrenceId || ''),
            startTimestamp,
            endTimestamp
        }
    };

    if (!calendarInstanceId || startTimestamp <= 0) {
        pendingEventEdit = null;
        clearAgendaScrollWorkflow(true);
        return;
    }

    openPendingEventEditor(event, 'occurrence');
    if (!(await sendAction('PrepareEventEdit', request))) {
        cancelPendingProviderEditor();
        clearAgendaScrollWorkflow(true);
    }
}

function requestDelete(sourceDialog) {
    if (!selectedEvent || !eventCanDelete(selectedEvent)) return;
    deleteSourceDialog = sourceDialog;
    document.getElementById('delete-confirm-summary').textContent = eventDisplaySummary(selectedEvent) || t('Untitled event');
    document.getElementById('delete-confirm-period').textContent = formatDeleteEventPeriod(selectedEvent);
    updateDeleteScope(selectedEvent);
    deleteConfirmDialog.showModal();
}

function updateDeleteScope(event) {
    const scope = document.getElementById('delete-scope');
    const occurrenceOption = document.getElementById('delete-scope-occurrence-option');
    const followingOption = document.getElementById('delete-scope-following-option');
    const seriesOption = document.getElementById('delete-scope-series-option');
    const occurrenceAllowed = Boolean(event.recurring) && Boolean(event.canDeleteOccurrence);
    const followingAllowed = eventCanDeleteFollowing(event);
    const seriesAllowed = Boolean(event.recurring) && Boolean(event.canDeleteSeries);
    occurrenceOption.classList.toggle('hidden', !occurrenceAllowed);
    followingOption.classList.toggle('hidden', !followingAllowed);
    seriesOption.classList.toggle('hidden', !seriesAllowed);
    scope.classList.toggle(
        'hidden',
        !event.recurring || (!occurrenceAllowed && !followingAllowed && !seriesAllowed)
    );

    const defaultValue = occurrenceAllowed ? 'occurrence' : (followingAllowed ? 'following' : 'series');
    scope.querySelectorAll('input[name="delete-scope"]').forEach(input => {
        input.checked = input.value === defaultValue;
    });
}

function selectedDeleteScope(event) {
    if (!event?.recurring) return '';
    const selected = document.querySelector('input[name="delete-scope"]:checked');
    return ['following', 'series'].includes(selected?.value) ? selected.value : 'occurrence';
}

function formatDeleteEventPeriod(event) {
    const start = eventStart(event);
    const end = eventEnd(event);
    if (event.allDay) {
        const displayEnd = end > start ? addDays(end, -1) : start;
        const dateRange = dayKey(displayEnd) === dayKey(start)
            ? formatDetailDate(start)
            : `${formatDetailDate(start)} – ${formatDetailDate(displayEnd)}`;
        return `${dateRange} · ${t('All day')}`;
    }
    return `${formatDetailDateTime(start)} – ${formatDetailDateTime(end)}`;
}

async function confirmDeleteEvent() {
    if (!selectedEvent || !eventCanDelete(selectedEvent)) {
        deleteConfirmDialog.close();
        return;
    }

    const event = selectedEvent;
    const sourceDialog = deleteSourceDialog;
    beginAgendaScrollWorkflow('delete');
    releaseAgendaScrollWorkflowAfterState();
    deleteConfirmButton.disabled = true;
    try {
        const success = await sendAction('DeleteEvent', {
            calendarInstanceId: event.calendarInstanceId,
            event: {
                resourceUrl: event.resourceUrl,
                etag: event.etag,
                ...microsoftTodoIdentity(event),
                ...recurrencePayload(event, selectedDeleteScope(event))
            }
        });
        if (success) {
            deleteConfirmDialog.close();
            sourceDialog?.close();
        } else {
            cancelAgendaScrollWorkflowRelease();
        }
    } finally {
        deleteConfirmButton.disabled = false;
    }
}

function eventIsRecurring(event) {
    const recurrenceType = String(event?.recurrenceType || '').trim().toLowerCase();
    return Boolean(event?.recurring)
        || Boolean(event?.seriesId)
        || ['master', 'occurrence', 'exception', 'unknown'].includes(recurrenceType);
}

function eventWriteCapability(event, capability) {
    const calendar = calendarEntryByInstanceId(event?.calendarInstanceId);
    return Boolean(event?.[capability]) || Boolean(calendar?.[capability]);
}

function eventCanUpdateOccurrence(event) {
    return hasActionBridge()
        && Boolean(event.canWrite)
        && (!eventIsRecurring(event) || eventWriteCapability(event, 'canUpdateOccurrence'));
}

function eventCanUpdateFollowing(event) {
    return hasActionBridge()
        && Boolean(event.canWrite)
        && eventIsRecurring(event)
        && eventWriteCapability(event, 'canUpdateFollowing')
        && Boolean(event.seriesId)
        && Boolean(event.occurrenceId)
        && Boolean(event.originalStart);
}

function eventCanUpdateSeries(event) {
    return hasActionBridge()
        && Boolean(event.canWrite)
        && eventIsRecurring(event)
        && eventWriteCapability(event, 'canUpdateSeries')
        && Boolean(event.seriesId);
}

function eventCanUpdate(event) {
    return eventCanUpdateOccurrence(event) || eventCanUpdateFollowing(event) || eventCanUpdateSeries(event);
}

function eventCanMove(event, writeScope = '') {
    if (!hasActionBridge() || !Boolean(event?.canWrite)) return false;
    if (event.localBuffer) return false;
    if (String(event?.sourceType || '').trim().toLowerCase() === 'microsoft-todo') return false;
    const reminder = eventReminderState(event);
    if (reminder.mode === 'complex') return false;
    if (reminder.mode === 'default') {
        const sourceCalendar = calendarEntryByInstanceId(event?.calendarInstanceId);
        if (calendarDefaultReminderState(sourceCalendar).mode === 'complex') return false;
    }
    if (!Boolean(event?.recurring)) {
        return eventCanUpdateOccurrence(event) && eventCanDelete(event);
    }

    const scope = writeScope || event.writeScope || 'occurrence';
    if (scope === 'series') {
        return eventCanUpdateSeries(event)
            && Boolean(event.canDeleteSeries)
            && event.recurrenceEditable !== false;
    }
    if (scope === 'following') {
        return eventCanUpdateFollowing(event)
            && eventCanDeleteFollowing(event)
            && event.recurrenceEditable !== false;
    }

    return eventCanUpdateOccurrence(event) && Boolean(event.canDeleteOccurrence);
}

function eventCanDeleteFollowing(event) {
    return hasActionBridge()
        && Boolean(event.canWrite)
        && Boolean(event.recurring)
        && Boolean(event.canUpdateFollowing)
        && Boolean(event.canDeleteSeries)
        && Boolean(event.seriesId)
        && Boolean(event.occurrenceId)
        && Boolean(event.originalStart);
}

function eventCanDelete(event) {
    return hasActionBridge()
        && Boolean(event.canWrite)
        && (!event.recurring
            || Boolean(event.canDeleteOccurrence)
            || eventCanDeleteFollowing(event)
            || Boolean(event.canDeleteSeries));
}

function recurrencePayload(event, writeScope = '') {
    const scope = writeScope || event.writeScope || '';
    return {
        recurrenceType: event.recurrenceType || (event.recurring ? 'unknown' : 'single'),
        seriesId: event.seriesId || '',
        occurrenceId: event.occurrenceId || '',
        originalStart: event.originalStart || '',
        recurrenceId: event.recurrenceId || '',
        recurring: Boolean(event.recurring),
        canUpdateOccurrence: Boolean(event.canUpdateOccurrence),
        canDeleteOccurrence: Boolean(event.canDeleteOccurrence),
        canUpdateFollowing: Boolean(event.canUpdateFollowing),
        canUpdateSeries: Boolean(event.canUpdateSeries),
        canDeleteSeries: Boolean(event.canDeleteSeries),
        writeScope: scope
    };
}

function eventReadOnlyReason(event) {
    if (eventCanUpdate(event) || eventCanDelete(event)) return '';
    const explicitReason = String(event?.readOnlyReason || '').trim();
    if (explicitReason) return explicitReason;
    if (!hasActionBridge()) return 'Editing events is unavailable because no action bridge is configured.';
    if (event.recurring || event.recurrenceId) return 'Recurring occurrences are currently read-only.';
    return 'This calendar is read-only.';
}

function setOptionalDetail(name, value) {
    const row = document.getElementById(`details-${name}-row`);
    const target = document.getElementById(`details-${name}`);
    const text = String(value || '').trim();
    target.textContent = text;
    row.classList.toggle('hidden', text === '');
}

function normalizedEventStatus(value, fallback = '') {
    const status = String(value || '').trim().toUpperCase();
    return ['CONFIRMED', 'TENTATIVE', 'CANCELLED'].includes(status) ? status : fallback;
}

function normalizedEventTransparency(value, fallback = 'OPAQUE') {
    const transparency = String(value || '').trim().toUpperCase();
    return ['OPAQUE', 'TRANSPARENT'].includes(transparency) ? transparency : fallback;
}

function eventStatusDetailText(event) {
    const status = normalizedEventStatus(event?.status);
    return {
        CONFIRMED: t('Confirmed'),
        TENTATIVE: t('Tentative'),
        CANCELLED: t('Cancelled')
    }[status] || '';
}

function eventAvailabilityDetailText(event) {
    const transparency = normalizedEventTransparency(event?.transparency);
    return transparency === 'TRANSPARENT' ? t('Free') : t('Busy');
}

function calendarSupportsEventStatus(calendar) {
    return Boolean(calendar?.canWriteStatus);
}

function calendarSupportsEventAvailability(calendar) {
    return Boolean(calendar?.canWriteTransparency);
}

function defaultEventStatus(calendar) {
    return normalizedEventStatus(calendar?.defaultStatus, 'CONFIRMED');
}

function defaultEventTransparency(calendar, allDay = false) {
    return normalizedEventTransparency(
        allDay ? calendar?.defaultAllDayTransparency : calendar?.defaultTransparency
    );
}

function loadEventStateEditor(event) {
    eventStatusInput.value = normalizedEventStatus(event?.status, defaultEventStatus(selectedCalendarEntry()));
    eventAvailabilityInput.value = normalizedEventTransparency(event?.transparency);
    eventStatusEdited = false;
    eventAvailabilityEdited = false;
    updateEventStateControls();
}

function resetEventStateEditor() {
    eventStatusInput.value = defaultEventStatus(selectedCalendarEntry());
    eventAvailabilityInput.value = defaultEventTransparency(
        selectedCalendarEntry(),
        document.getElementById('event-all-day').checked
    );
    eventStatusEdited = false;
    eventAvailabilityEdited = false;
    updateEventStateControls();
}

function updateEventStateDefaults() {
    if (selectedEvent === null) {
        if (!eventStatusEdited) {
            eventStatusInput.value = defaultEventStatus(selectedCalendarEntry());
        }
        if (!eventAvailabilityEdited) {
            eventAvailabilityInput.value = defaultEventTransparency(
                selectedCalendarEntry(),
                document.getElementById('event-all-day').checked
            );
        }
    }
    updateEventStateControls();
}

function updateEventStateControls() {
    const calendar = selectedCalendarEntry();
    const nativeTask = eventTask.checked && selectedCalendarUsesMicrosoftTodo();
    eventStatusInput.disabled = !eventDialogEditable || nativeTask || !calendarSupportsEventStatus(calendar);
    eventAvailabilityInput.disabled = !eventDialogEditable || nativeTask || !calendarSupportsEventAvailability(calendar);
    synchronizeIPSViewEventStatePickers();
}

const ipsViewEventStatePickers = new Map();
let ipsViewEventSelectSequence = 0;

function initializeIPSViewEventStatePickers() {
    if (calendarVisualization.mode !== 'ipsview') return;

    eventDialog.querySelectorAll('select').forEach(select => initializeIPSViewEventStatePicker(select));
}

function initializeIPSViewEventStatePicker(select) {
    if (calendarVisualization.mode !== 'ipsview'
        || !(select instanceof HTMLSelectElement)
        || ipsViewEventStatePickers.has(select)) return;

    if (!select.id) {
        ipsViewEventSelectSequence += 1;
        select.id = `event-dialog-select-${ipsViewEventSelectSequence}`;
    }
    const row = select.closest('.form-row');
    const label = row instanceof HTMLElement
        ? Array.from(row.querySelectorAll('label')).find(candidate => candidate.htmlFor === select.id)
            || row.querySelector('label')
        : null;
    if (!(row instanceof HTMLElement) || !(label instanceof HTMLLabelElement)) return;

    const picker = element('div', 'calendar-picker event-state-picker');
    const trigger = document.createElement('button');
    const value = document.createElement('span');
    const chevron = document.createElement('span');
    const options = element('div', 'calendar-picker-options hidden');

    trigger.type = 'button';
    trigger.className = 'calendar-picker-trigger';
    trigger.id = `${select.id}-trigger`;
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', `${select.id}-options`);
    value.id = `${select.id}-value`;
    chevron.className = 'calendar-picker-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '⌄';
    trigger.append(value, chevron);

    options.id = `${select.id}-options`;
    options.setAttribute('role', 'listbox');
    label.id = label.id || `${select.id}-label`;
    label.htmlFor = trigger.id;
    options.setAttribute('aria-labelledby', label.id);

    trigger.addEventListener('click', event => {
        event.stopPropagation();
        toggleIPSViewEventStatePicker(select);
    });
    trigger.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openIPSViewEventStatePicker(select, true);
        } else if (event.key === 'Escape') {
            closeIPSViewEventStatePicker(select);
        }
    });

    picker.append(trigger, options);
    select.classList.add('hidden');
    select.setAttribute('aria-hidden', 'true');
    row.appendChild(picker);
    ipsViewEventStatePickers.set(select, { picker, trigger, value, options });
    synchronizeIPSViewEventStatePicker(select);
}

function rebuildIPSViewEventStatePickerOptions(select, picker) {
    picker.options.replaceChildren();
    Array.from(select.options).forEach(nativeOption => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'calendar-picker-option';
        if (calendarVisualization.mode === 'ipsview') option.tabIndex = -1;
        option.dataset.value = nativeOption.value;
        option.setAttribute('role', 'option');
        option.textContent = t(nativeOption.dataset.i18n || nativeOption.textContent.trim());
        option.disabled = nativeOption.disabled;
        option.setAttribute('aria-disabled', String(nativeOption.disabled));
        option.addEventListener('click', event => {
            event.stopPropagation();
            if (option.disabled) return;
            select.value = option.dataset.value || '';
            select.dispatchEvent(new Event('change', { bubbles: true }));
            synchronizeIPSViewEventStatePicker(select);
            closeIPSViewEventStatePicker(select);
            picker.trigger.focus();
        });
        option.addEventListener('keydown', event => handleIPSViewEventStateOptionKeydown(event, select));
        picker.options.appendChild(option);
    });
}

function synchronizeIPSViewEventStatePicker(select) {
    const picker = ipsViewEventStatePickers.get(select);
    if (!picker) return;

    const nativeOptions = Array.from(select.options);
    const pickerOptions = Array.from(picker.options.querySelectorAll('.calendar-picker-option'));
    const optionsChanged = nativeOptions.length !== pickerOptions.length
        || nativeOptions.some((nativeOption, index) => pickerOptions[index]?.dataset.value !== nativeOption.value)
        || nativeOptions.some((nativeOption, index) => {
            const option = pickerOptions[index];
            return option
                && (option.textContent !== t(nativeOption.dataset.i18n || nativeOption.textContent.trim())
                    || option.disabled !== nativeOption.disabled);
        });
    if (optionsChanged) rebuildIPSViewEventStatePickerOptions(select, picker);

    const selectedOption = nativeOptions.find(option => option.value === select.value) || null;
    picker.value.textContent = selectedOption
        ? t(selectedOption.dataset.i18n || selectedOption.textContent.trim())
        : '';
    picker.trigger.disabled = select.disabled;
    picker.trigger.setAttribute('aria-disabled', String(select.disabled));
    if (select.disabled) closeIPSViewEventStatePicker(select);

    picker.options.querySelectorAll('.calendar-picker-option').forEach(option => {
        const selected = option.dataset.value === select.value;
        option.setAttribute('aria-selected', String(selected));
    });
}

function synchronizeIPSViewEventStatePickers() {
    ipsViewEventStatePickers.forEach((picker, select) => {
        if (!select.isConnected || !picker.picker.isConnected) {
            ipsViewEventStatePickers.delete(select);
            return;
        }
        synchronizeIPSViewEventStatePicker(select);
    });
}

function openIPSViewEventStatePicker(select, focusSelected = false) {
    const picker = ipsViewEventStatePickers.get(select);
    if (!picker || picker.trigger.disabled) return;
    closeIPSViewEventStatePickers(select);
    picker.options.classList.remove('hidden');
    picker.trigger.setAttribute('aria-expanded', 'true');
    if (focusSelected) {
        const selected = picker.options.querySelector('[aria-selected="true"]')
            || picker.options.querySelector('.calendar-picker-option');
        selected?.focus();
    }
}

function closeIPSViewEventStatePicker(select) {
    const picker = ipsViewEventStatePickers.get(select);
    if (!picker) return;
    picker.options.classList.add('hidden');
    picker.trigger.setAttribute('aria-expanded', 'false');
}

function closeIPSViewEventStatePickers(exceptSelect = null) {
    ipsViewEventStatePickers.forEach((picker, select) => {
        if (select !== exceptSelect) closeIPSViewEventStatePicker(select);
    });
}

function toggleIPSViewEventStatePicker(select) {
    const picker = ipsViewEventStatePickers.get(select);
    if (!picker) return;
    if (picker.options.classList.contains('hidden')) {
        openIPSViewEventStatePicker(select);
    } else {
        closeIPSViewEventStatePicker(select);
    }
}

function handleIPSViewEventStateOptionKeydown(event, select) {
    const picker = ipsViewEventStatePickers.get(select);
    if (!picker) return;
    const options = Array.from(picker.options.querySelectorAll('.calendar-picker-option:not(:disabled)'));
    const currentIndex = options.indexOf(event.currentTarget);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown') nextIndex = Math.min(options.length - 1, currentIndex + 1);
    else if (event.key === 'ArrowUp') nextIndex = Math.max(0, currentIndex - 1);
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = options.length - 1;
    else if (event.key === 'Escape') {
        event.preventDefault();
        closeIPSViewEventStatePicker(select);
        picker.trigger.focus();
        return;
    } else {
        return;
    }
    event.preventDefault();
    options[nextIndex]?.focus();
}

function appendEventStateChanges(eventData, targetCalendar, moving, allDay) {
    if (eventData.task && ((!selectedEvent || moving) && Boolean(targetCalendar?.microsoftTodoEnabled)
        || String(selectedEvent?.sourceType || '').toLowerCase() === 'microsoft-todo')) return;
    if (calendarSupportsEventStatus(targetCalendar)) {
        const defaultStatus = defaultEventStatus(targetCalendar);
        const status = normalizedEventStatus(eventStatusInput.value, defaultStatus);
        const baselineStatus = selectedEvent && !moving
            ? normalizedEventStatus(selectedEvent.status, defaultStatus)
            : defaultStatus;
        if (eventStatusEdited || status !== baselineStatus) {
            eventData.status = status;
        }
    }

    if (calendarSupportsEventAvailability(targetCalendar)) {
        const transparency = normalizedEventTransparency(eventAvailabilityInput.value);
        const baselineTransparency = selectedEvent && !moving
            ? normalizedEventTransparency(selectedEvent.transparency)
            : defaultEventTransparency(targetCalendar, allDay);
        if (eventAvailabilityEdited || transparency !== baselineTransparency) {
            eventData.transparency = transparency;
        }
    }
}

function formatDetailDate(date) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

function formatDetailDateTime(date) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function openExistingEvent(event, writeScope = '') {
    setEventDialogLoading();
    const scope = event.recurring ? (writeScope || event.writeScope || 'occurrence') : '';
    selectedEvent = { ...event, writeScope: scope };
    importedIcsTimezone = '';
    icsImportFile.value = '';
    icsImportButton.classList.add('hidden');
    const editingSeries = Boolean(selectedEvent.recurring) && scope === 'series';
    const editingFollowing = Boolean(selectedEvent.recurring) && scope === 'following';
    const recurringOccurrence = Boolean(selectedEvent.recurring) && !editingSeries && !editingFollowing;
    const editable = editingSeries
        ? eventCanUpdateSeries(selectedEvent)
        : editingFollowing
            ? eventCanUpdateFollowing(selectedEvent)
            : eventCanUpdateOccurrence(selectedEvent);
    const canMove = editable && eventCanMove(selectedEvent, scope);
    const recurringTargetRequired = editingSeries || editingFollowing;
    const availableCalendars = editable
        ? calendarState.calendars.filter(calendar => calendar.instanceId === selectedEvent.calendarInstanceId
            || (canMove
                && calendar.canWrite
                && (!recurringTargetRequired || calendar.canCreateRecurrence)))
        : calendarState.calendars;
    populateCalendarSelect(availableCalendars, selectedEvent.calendarInstanceId);
    setCalendarSelectDisabled(!canMove);
    document.getElementById('dialog-title').textContent = t(editingSeries ? 'Edit recurring event' : 'Edit event');
    document.getElementById('event-summary').value = editableEventSummary(selectedEvent);
    document.getElementById('event-location').value = selectedEvent.location || '';
    document.getElementById('event-description').value = selectedEvent.description || '';
    document.getElementById('event-all-day').checked = Boolean(selectedEvent.allDay);
    loadTaskEditor(selectedEvent);
    loadEventStateEditor(selectedEvent);
    loadAnniversaryEditor(selectedEvent);
    setDateInputs(
        eventStart(selectedEvent),
        eventEnd(selectedEvent),
        Boolean(selectedEvent.allDay),
        Boolean(selectedEvent.allDay)
    );
    if (editingSeries || editingFollowing) {
        loadRecurrenceEditor(selectedEvent);
    } else if (!selectedEvent.recurring) {
        resetRecurrenceEditor(eventStart(selectedEvent));
    } else {
        updateRecurrenceAvailability();
    }
    loadReminderEditor(selectedEvent);
    const descriptionEditable = editable && !Boolean(selectedEvent.onlineMeeting);
    setDialogEditable(editable, descriptionEditable);
    document.getElementById('delete-button').classList.toggle('hidden', !eventCanDelete(selectedEvent));
    const note = document.getElementById('dialog-note');
    if (!editable) {
        note.textContent = t(eventReadOnlyReason(selectedEvent));
        note.classList.remove('hidden');
    } else if (String(selectedEvent.sourceType || '').toLowerCase() === 'microsoft-todo'
        && selectedEvent.taskNativeRecurrence && !selectedEvent.taskCompleted) {
        note.textContent = t('Changing the due date also realigns the Microsoft To Do recurrence. Future tasks are provided by Microsoft after completion.');
        note.classList.remove('hidden');
    } else if (editingSeries) {
        note.textContent = selectedEvent.recurrenceEditable === false
            ? `${t('Changes will apply to the entire recurring series.')} ${t('The recurrence pattern of this series cannot be edited here.')}`
            : t('Changes will apply to the entire recurring series.');
        note.classList.remove('hidden');
    } else if (editingFollowing) {
        note.textContent = `${t('Changes will apply to this and all following occurrences.')} ${t('Existing exceptions from this occurrence onward will be reset.')}`;
        note.classList.remove('hidden');
    } else if (recurringOccurrence) {
        note.textContent = t('Only this occurrence of the recurring event will be changed.');
        note.classList.remove('hidden');
    } else if (selectedEvent.localBuffer) {
        note.textContent = t('Stored only in Symcon; not sent to the calendar provider.');
        note.classList.remove('hidden');
    } else if (!descriptionEditable) {
        note.textContent = t('The description of Microsoft online meetings is protected and cannot be edited here.');
        note.classList.remove('hidden');
    } else {
        note.classList.add('hidden');
    }
    updateDialogColor();
    updateSaveButtonLabel();
    updateTaskMoveNote();
    showEventDialog();
}

function populateCalendarSelect(calendars, selectedId) {
    eventCalendarOptions.replaceChildren();
    calendars.forEach(calendar => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'calendar-picker-option';
        if (calendarVisualization.mode === 'ipsview') option.tabIndex = -1;
        option.dataset.value = String(calendar.instanceId);
        option.textContent = calendar.name;
        option.setAttribute('role', 'option');
        option.addEventListener('click', () => {
            selectCalendarOption(calendar.instanceId, true);
            eventCalendarTrigger.focus();
        });
        option.addEventListener('keydown', handleCalendarOptionKeydown);
        eventCalendarOptions.appendChild(option);
    });

    const selectedCalendar = calendars.find(calendar => calendar.instanceId === Number(selectedId))
        || calendars[0]
        || null;
    selectCalendarOption(selectedCalendar?.instanceId || 0, false);
    setCalendarSelectDisabled(selectedCalendar === null);
}

function selectCalendarOption(instanceId, notify) {
    const value = String(Number(instanceId) || '');
    eventCalendarInput.value = value;
    let selectedOption = null;
    eventCalendarOptions.querySelectorAll('.calendar-picker-option').forEach(option => {
        const selected = option.dataset.value === value;
        option.setAttribute('aria-selected', String(selected));
        if (selected) selectedOption = option;
    });
    eventCalendarValue.textContent = selectedOption?.textContent || '';
    closeCalendarPicker();
    if (notify) {
        eventCalendarInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
}

function setCalendarSelectDisabled(disabled) {
    eventCalendarInput.disabled = disabled;
    eventCalendarTrigger.disabled = disabled;
    eventCalendarTrigger.setAttribute('aria-disabled', String(disabled));
    if (disabled) closeCalendarPicker();
}

function openCalendarPicker(focusSelected = false) {
    if (eventCalendarTrigger.disabled) return;
    eventCalendarOptions.classList.remove('hidden');
    eventCalendarTrigger.setAttribute('aria-expanded', 'true');
    if (focusSelected) {
        const selected = eventCalendarOptions.querySelector('[aria-selected="true"]')
            || eventCalendarOptions.querySelector('.calendar-picker-option');
        selected?.focus();
    }
}

function closeCalendarPicker() {
    eventCalendarOptions.classList.add('hidden');
    eventCalendarTrigger.setAttribute('aria-expanded', 'false');
}

function toggleCalendarPicker() {
    if (eventCalendarOptions.classList.contains('hidden')) {
        openCalendarPicker();
    } else {
        closeCalendarPicker();
    }
}

function handleIPSViewPickerTab(event) {
    if (calendarVisualization.mode !== 'ipsview' || event.key !== 'Tab') return;
    const picker = event.target.closest?.('.calendar-picker');
    if (!picker || !eventDialog.contains(picker)) return;
    const trigger = picker.querySelector('.calendar-picker-trigger[aria-expanded="true"]');
    if (!trigger) return;
    picker.querySelector('.calendar-picker-options')?.classList.add('hidden');
    trigger.setAttribute('aria-expanded', 'false');
    // Let native Tab/Shift+Tab proceed from the field, not a hidden option.
    // Do not preventDefault: date segments and other native controls keep their behavior.
    trigger.focus();
}

function handleCalendarOptionKeydown(event) {
    const options = Array.from(eventCalendarOptions.querySelectorAll('.calendar-picker-option'));
    const currentIndex = options.indexOf(event.currentTarget);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown') nextIndex = Math.min(options.length - 1, currentIndex + 1);
    else if (event.key === 'ArrowUp') nextIndex = Math.max(0, currentIndex - 1);
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = options.length - 1;
    else if (event.key === 'Escape') {
        event.preventDefault();
        closeCalendarPicker();
        eventCalendarTrigger.focus();
        return;
    } else {
        return;
    }
    event.preventDefault();
    options[nextIndex]?.focus();
}

function calendarEntryByInstanceId(instanceId) {
    const normalizedId = Number(instanceId);
    return calendarState.calendars.find(calendar => Number(calendar.instanceId) === normalizedId) || null;
}

function selectedCalendarEntry() {
    return calendarEntryByInstanceId(eventCalendarInput.value);
}

function selectedCalendarUsesMicrosoftTodo() {
    if (selectedEvent && Number(selectedEvent.calendarInstanceId) === Number(eventCalendarInput.value)) {
        return String(selectedEvent.sourceType || '').trim().toLowerCase() === 'microsoft-todo';
    }
    return Boolean(selectedCalendarEntry()?.microsoftTodoEnabled);
}

function eventReminderState(event) {
    const reminder = event?.reminder;
    if (!reminder || typeof reminder !== 'object' || Array.isArray(reminder)) {
        return { mode: 'none', minutesBeforeStart: null, reminders: [], editable: true };
    }

    const mode = ['default', 'none', 'custom', 'multiple', 'complex'].includes(reminder.mode)
        ? reminder.mode
        : 'complex';
    const editable = reminder.editable !== false && mode !== 'complex';
    if (mode === 'custom') {
        const minutes = Number(reminder.minutesBeforeStart);
        if (!Number.isInteger(minutes) || minutes < 0 || minutes > 40320) {
            return { mode: 'complex', minutesBeforeStart: null, reminders: [], editable: false };
        }
        return { mode, minutesBeforeStart: minutes, reminders: [minutes], editable };
    }
    if (mode === 'multiple') {
        const items = Array.isArray(reminder.reminders) ? reminder.reminders : [];
        const minutes = items.map(item => Number(item?.minutesBeforeStart));
        if (minutes.length < 2
            || minutes.length > 5
            || minutes.some(value => !Number.isInteger(value) || value < 0 || value > 40320)
            || new Set(minutes).size !== minutes.length) {
            return { mode: 'complex', minutesBeforeStart: null, reminders: [], editable: false };
        }
        return { mode, minutesBeforeStart: null, reminders: minutes, editable };
    }

    return { mode, minutesBeforeStart: null, reminders: [], editable };
}

function calendarDefaultReminderState(calendar) {
    if (!calendar || !Boolean(calendar.canUseDefaultReminder)) {
        return { mode: 'complex', minutesBeforeStart: null, reminders: [], editable: false };
    }

    const reminder = calendar.defaultReminder;
    if (!reminder || typeof reminder !== 'object' || Array.isArray(reminder)) {
        return { mode: 'complex', minutesBeforeStart: null, reminders: [], editable: false };
    }

    const mode = ['none', 'custom', 'multiple', 'complex'].includes(reminder.mode)
        ? reminder.mode
        : 'complex';
    if (mode === 'custom') {
        const minutes = Number(reminder.minutesBeforeStart);
        if (!Number.isInteger(minutes) || minutes < 0 || minutes > 40320) {
            return { mode: 'complex', minutesBeforeStart: null, reminders: [], editable: false };
        }
        return {
            mode,
            minutesBeforeStart: minutes,
            reminders: [minutes],
            editable: reminder.editable !== false
        };
    }
    if (mode === 'multiple') {
        const items = Array.isArray(reminder.reminders) ? reminder.reminders : [];
        const minutes = items.map(item => Number(item?.minutesBeforeStart));
        if (minutes.length < 2
            || minutes.length > 5
            || minutes.some(value => !Number.isInteger(value) || value < 0 || value > 40320)
            || new Set(minutes).size !== minutes.length) {
            return { mode: 'complex', minutesBeforeStart: null, reminders: [], editable: false };
        }
        return {
            mode,
            minutesBeforeStart: null,
            reminders: minutes,
            editable: reminder.editable !== false
        };
    }

    return {
        mode,
        minutesBeforeStart: null,
        reminders: [],
        editable: reminder.editable !== false && mode !== 'complex'
    };
}

function maxReminderCount(calendar = selectedCalendarEntry()) {
    const value = Number(calendar?.maxReminders);
    return Math.max(1, Math.min(5, Number.isInteger(value) ? value : 1));
}

function reminderEditorEntries() {
    return [
        { valueInput: eventReminderValue, unitSelect: eventReminderUnit, removeButton: null },
        ...Array.from(eventReminderExtraList.querySelectorAll('.reminder-extra-entry')).map(entry => ({
            valueInput: entry.querySelector('.event-reminder-extra-value'),
            unitSelect: entry.querySelector('.event-reminder-extra-unit'),
            removeButton: entry.querySelector('[data-reminder-remove]')
        }))
    ].filter(entry => entry.valueInput && entry.unitSelect);
}

function createReminderUnitSelect() {
    const select = document.createElement('select');
    select.className = 'event-reminder-extra-unit';
    [
        ['minutes', 'Minutes'],
        ['hours', 'Hours'],
        ['days', 'Days'],
        ['weeks', 'Weeks']
    ].forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = t(label);
        select.append(option);
    });
    return select;
}

function appendReminderEditorEntry(minutesBeforeStart) {
    const entry = document.createElement('div');
    entry.className = 'reminder-extra-entry';

    const fields = document.createElement('div');
    fields.className = 'form-row two';

    const valueRow = document.createElement('div');
    valueRow.className = 'form-row';
    const valueLabel = document.createElement('label');
    valueLabel.textContent = t('Before start');
    const valueInput = document.createElement('input');
    valueInput.type = 'number';
    valueInput.min = '0';
    valueInput.max = '40320';
    valueInput.className = 'event-reminder-extra-value';
    valueRow.append(valueLabel, valueInput);

    const unitRow = document.createElement('div');
    unitRow.className = 'form-row';
    const unitLabel = document.createElement('label');
    unitLabel.textContent = t('Unit');
    const unitSelect = createReminderUnitSelect();
    unitRow.append(unitLabel, unitSelect);

    fields.append(valueRow, unitRow);

    const actions = document.createElement('div');
    actions.className = 'form-row';
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'secondary-button';
    removeButton.dataset.reminderRemove = 'true';
    removeButton.textContent = t('Remove reminder');
    actions.append(removeButton);

    entry.append(fields, actions);
    eventReminderExtraList.append(entry);
    initializeIPSViewEventStatePicker(unitSelect);
    setReminderFieldsFromMinutes(valueInput, unitSelect, minutesBeforeStart);
    synchronizeIPSViewEventStatePicker(unitSelect);
}

function clearExtraReminderEntries() {
    eventReminderExtraList.replaceChildren();
}

function resetReminderEditor() {
    reminderDefaultResolvedForMove = false;
    const calendar = selectedCalendarEntry();
    const allowDefault = Boolean(calendar?.canUseDefaultReminder || calendar?.canCreateWithDefaultReminder);
    const defaultOption = eventReminderMode.querySelector('option[value="default"]');
    if (defaultOption) defaultOption.disabled = !allowDefault;
    eventReminderMode.value = allowDefault ? 'default' : 'none';
    clearExtraReminderEntries();
    setReminderFieldsFromMinutes(eventReminderValue, eventReminderUnit, 15);
    updateReminderControls();
}

function loadReminderEditor(event) {
    reminderDefaultResolvedForMove = false;
    const reminder = eventReminderState(event);
    eventReminderMode.value = ['custom', 'multiple'].includes(reminder.mode) ? 'custom' : reminder.mode;
    if (reminder.reminders.length > 0) {
        setReminderEditorValues(reminder.reminders);
    } else {
        clearExtraReminderEntries();
        setReminderFieldsFromMinutes(eventReminderValue, eventReminderUnit, 15);
    }
    updateReminderControls();
}

function setReminderEditorValues(minutesBeforeStart) {
    const values = Array.isArray(minutesBeforeStart) && minutesBeforeStart.length > 0
        ? minutesBeforeStart.slice(0, 5)
        : [15];
    clearExtraReminderEntries();
    setReminderFieldsFromMinutes(eventReminderValue, eventReminderUnit, values[0]);
    values.slice(1).forEach(value => appendReminderEditorEntry(value));
}

function setReminderFieldsFromMinutes(valueInput, unitSelect, minutes) {
    const value = Math.max(0, Math.min(40320, Number(minutes) || 0));
    const units = [
        ['weeks', 10080],
        ['days', 1440],
        ['hours', 60],
        ['minutes', 1]
    ];
    const selected = units.find(([, multiplier]) => value > 0 && value % multiplier === 0)
        || ['minutes', 1];
    unitSelect.value = selected[0];
    valueInput.value = String(value / selected[1]);
}

function reminderUnitMultiplier(unit = eventReminderUnit.value) {
    return {
        minutes: 1,
        hours: 60,
        days: 1440,
        weeks: 10080
    }[unit] || 1;
}

function reminderMinutesFromEntry(entry) {
    const value = Number(entry.valueInput.value);
    const minutes = value * reminderUnitMultiplier(entry.unitSelect.value);
    return Number.isInteger(value) && value >= 0 && Number.isInteger(minutes) && minutes <= 40320
        ? minutes
        : null;
}

function nextReminderDefaultMinutes() {
    const used = new Set(reminderEditorEntries().map(reminderMinutesFromEntry).filter(value => value !== null));
    return [60, 1440, 10080, 30, 10, 5, 0].find(value => !used.has(value)) ?? 15;
}

function resolveDefaultReminderForCalendarMove() {
    if (!selectedEvent || eventReminderState(selectedEvent).mode !== 'default') return;

    const sourceInstanceId = Number(selectedEvent.calendarInstanceId);
    const targetInstanceId = Number(eventCalendarInput.value);
    if (sourceInstanceId === targetInstanceId) {
        if (reminderDefaultResolvedForMove) {
            eventReminderMode.value = 'default';
            clearExtraReminderEntries();
            setReminderFieldsFromMinutes(eventReminderValue, eventReminderUnit, 15);
            reminderDefaultResolvedForMove = false;
        }
        return;
    }
    if (eventReminderMode.value !== 'default') return;

    const sourceDefault = calendarDefaultReminderState(calendarEntryByInstanceId(sourceInstanceId));
    if (sourceDefault.mode === 'none') {
        eventReminderMode.value = 'none';
        reminderDefaultResolvedForMove = true;
    } else if (['custom', 'multiple'].includes(sourceDefault.mode) && sourceDefault.reminders.length > 0) {
        eventReminderMode.value = 'custom';
        setReminderEditorValues(sourceDefault.reminders);
        reminderDefaultResolvedForMove = true;
    }
}

function reminderLimitMessage(maxReminders) {
    return t('This calendar supports up to %d reminders.').replace('%d', String(maxReminders));
}

function updateReminderControls() {
    const selectedReminder = selectedEvent ? eventReminderState(selectedEvent) : null;
    const reminderEditable = eventDialogEditable
        && !(eventTask.checked && selectedCalendarUsesMicrosoftTodo())
        && (!selectedReminder || selectedReminder.editable);
    const selectedCalendar = selectedCalendarEntry();
    const defaultAllowed = selectedEvent
        ? Boolean(selectedCalendar?.canUseDefaultReminder)
        : Boolean(selectedCalendar?.canUseDefaultReminder || selectedCalendar?.canCreateWithDefaultReminder);
    const defaultOption = eventReminderMode.querySelector('option[value="default"]');
    if (defaultOption) {
        defaultOption.disabled = !defaultAllowed;
    }
    if (!selectedEvent && !defaultAllowed && eventReminderMode.value === 'default') {
        eventReminderMode.value = 'none';
    }

    eventReminderMode.disabled = !reminderEditable;
    const custom = reminderEditable && eventReminderMode.value === 'custom';
    eventReminderCustomRow.classList.toggle('hidden', !custom);
    eventReminderExtraList.classList.toggle('hidden', !custom);

    const entries = reminderEditorEntries();
    const limits = {
        minutes: 40320,
        hours: 672,
        days: 28,
        weeks: 4
    };
    entries.forEach(entry => {
        entry.valueInput.disabled = !custom;
        entry.unitSelect.disabled = !custom;
        entry.valueInput.required = custom;
        entry.removeButton && (entry.removeButton.disabled = !custom);
        entry.valueInput.max = String(limits[entry.unitSelect.value] || 40320);
        if (Number(entry.valueInput.value) > Number(entry.valueInput.max)) {
            entry.valueInput.value = entry.valueInput.max;
        }
    });

    const maxReminders = maxReminderCount(selectedCalendar);
    eventReminderAddRow.classList.toggle('hidden', !custom || entries.length >= maxReminders);
    eventReminderAddButton.disabled = !custom || entries.length >= maxReminders;

    eventReminderValue.setCustomValidity('');
    if (custom && entries.length > maxReminders) {
        eventReminderValue.setCustomValidity(reminderLimitMessage(maxReminders));
        return;
    }

    const minutes = entries.map(reminderMinutesFromEntry);
    const validMinutes = minutes.filter(value => value !== null);
    if (custom && validMinutes.length === minutes.length && new Set(validMinutes).size !== validMinutes.length) {
        eventReminderValue.setCustomValidity(t('Reminder times must be unique.'));
    }
    synchronizeIPSViewEventStatePickers();
}

function reminderEditorValue() {
    if (eventReminderMode.disabled || eventReminderMode.value === 'complex') {
        return null;
    }
    if (eventReminderMode.value === 'default') {
        return Boolean(selectedCalendarEntry()?.canUseDefaultReminder)
            ? { mode: 'default' }
            : null;
    }
    if (eventReminderMode.value === 'none') {
        return { mode: 'none' };
    }
    if (eventReminderMode.value !== 'custom') {
        return null;
    }

    const minutes = reminderEditorEntries().map(reminderMinutesFromEntry);
    if (minutes.some(value => value === null)
        || minutes.length < 1
        || minutes.length > maxReminderCount()
        || new Set(minutes).size !== minutes.length) {
        return null;
    }
    if (minutes.length === 1) {
        return {
            mode: 'custom',
            minutesBeforeStart: minutes[0]
        };
    }

    return {
        mode: 'multiple',
        reminders: minutes.map(minutesBeforeStart => ({ minutesBeforeStart }))
    };
}

function reminderOffsetText(minutes) {
    const normalizedMinutes = Math.max(0, Number(minutes) || 0);
    const units = [
        ['Week', 'Weeks', 10080],
        ['Day', 'Days', 1440],
        ['Hour', 'Hours', 60],
        ['Minute', 'Minutes', 1]
    ];
    const selected = units.find(([, , multiplier]) => normalizedMinutes > 0 && normalizedMinutes % multiplier === 0)
        || ['Minute', 'Minutes', 1];
    const value = normalizedMinutes / selected[2];
    const unit = t(value === 1 ? selected[0] : selected[1]);
    return `${value} ${unit} · ${t('Before start')}`;
}

function reminderOffsetsText(reminder) {
    return reminder.reminders.map(reminderOffsetText).join(', ');
}

function reminderDetailText(event) {
    const reminder = eventReminderState(event);
    if (reminder.mode === 'none') return '';
    if (reminder.mode === 'complex') return t('Existing reminder settings');
    if (reminder.mode === 'default') {
        const sourceDefault = calendarDefaultReminderState(calendarEntryByInstanceId(event?.calendarInstanceId));
        if (sourceDefault.mode === 'none') {
            return `${t('Calendar default')} · ${t('No reminder')}`;
        }
        if (['custom', 'multiple'].includes(sourceDefault.mode) && sourceDefault.reminders.length > 0) {
            return `${t('Calendar default')} · ${reminderOffsetsText(sourceDefault)}`;
        }
        return t('Calendar default');
    }

    return reminderOffsetsText(reminder);
}

function resetRecurrenceEditor(start) {
    recurrencePatternContext = null;
    setRecurrenceNoneOptionDisabled(false);
    eventRecurrenceFrequency.value = 'none';
    eventRecurrenceInterval.value = '1';
    eventRecurrenceEndMode.value = 'never';
    eventRecurrenceCount.value = '10';
    eventRecurrenceUntil.value = '';
    eventRecurrenceWeekdays.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.checked = false;
    });
    const patternControls = recurrencePatternControls();
    patternControls.mode.value = 'absolute';
    patternControls.index.value = 'first';
    selectDefaultRecurrenceWeekday(start);
    updateRecurrenceAvailability();
}

function setRecurrenceNoneOptionDisabled(disabled) {
    const option = eventRecurrenceFrequency.querySelector('option[value="none"]');
    if (option) option.disabled = disabled;
}

function loadRecurrenceEditor(event) {
    const recurrence = event.recurrenceSettings && typeof event.recurrenceSettings === 'object'
        ? event.recurrenceSettings
        : {};
    recurrencePatternContext = {
        frequency: String(recurrence.frequency || '').toUpperCase(),
        patternMode: recurrence.patternMode === 'relative' ? 'relative' : 'absolute',
        relativeIndex: ['first', 'second', 'third', 'fourth', 'last'].includes(recurrence.relativeIndex)
            ? recurrence.relativeIndex
            : 'first',
        weekStart: String(recurrence.weekStart || ''),
        dayOfMonth: Number(recurrence.dayOfMonth) || 0,
        month: Number(recurrence.month) || 0,
        recurrenceTimeZone: String(recurrence.recurrenceTimeZone || ''),
        startDate: localDate(eventStart(event))
    };
    const editable = event.recurrenceEditable !== false && Boolean(recurrence.frequency);
    setRecurrenceNoneOptionDisabled(editable);
    eventRecurrenceFrequency.value = editable ? String(recurrence.frequency).toLowerCase() : 'none';
    eventRecurrenceInterval.value = String(Math.max(1, Number(recurrence.interval) || 1));
    eventRecurrenceEndMode.value = ['count', 'until'].includes(recurrence.endMode)
        ? recurrence.endMode
        : 'never';
    eventRecurrenceCount.value = String(Math.max(1, Number(recurrence.count) || 10));
    eventRecurrenceUntil.value = String(recurrence.until || '');
    const selectedWeekdays = new Set(Array.isArray(recurrence.byDay) ? recurrence.byDay : []);
    eventRecurrenceWeekdays.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.checked = selectedWeekdays.has(input.value);
    });
    const patternControls = recurrencePatternControls();
    patternControls.mode.value = recurrencePatternContext.patternMode;
    patternControls.index.value = recurrencePatternContext.relativeIndex;
    if (editable
        && (eventRecurrenceFrequency.value === 'weekly' || recurrencePatternContext.patternMode === 'relative')
        && selectedWeekdays.size === 0) {
        selectDefaultRecurrenceWeekday(eventStart(event));
    }
    updateRecurrenceAvailability();
}

function recurrencePatternControls() {
    let row = document.getElementById('event-recurrence-pattern-row');
    if (row) {
        return {
            row,
            mode: document.getElementById('event-recurrence-pattern-mode'),
            index: document.getElementById('event-recurrence-relative-index')
        };
    }

    row = document.createElement('div');
    row.id = 'event-recurrence-pattern-row';
    row.className = 'form-row two hidden';

    const modeRow = document.createElement('div');
    modeRow.className = 'form-row';
    const modeLabel = document.createElement('label');
    modeLabel.htmlFor = 'event-recurrence-pattern-mode';
    modeLabel.textContent = t('Pattern');
    const mode = document.createElement('select');
    mode.id = 'event-recurrence-pattern-mode';
    const absolute = document.createElement('option');
    absolute.value = 'absolute';
    const relative = document.createElement('option');
    relative.value = 'relative';
    relative.textContent = t('Weekday position');
    mode.append(absolute, relative);
    modeRow.append(modeLabel, mode);

    const indexRow = document.createElement('div');
    indexRow.className = 'form-row';
    indexRow.id = 'event-recurrence-relative-index-row';
    const indexLabel = document.createElement('label');
    indexLabel.htmlFor = 'event-recurrence-relative-index';
    indexLabel.textContent = t('Position');
    const index = document.createElement('select');
    index.id = 'event-recurrence-relative-index';
    const labels = { first: 'First', second: 'Second', third: 'Third', fourth: 'Fourth', last: 'Last' };
    Object.entries(labels).forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = t(label);
        index.appendChild(option);
    });
    indexRow.append(indexLabel, index);
    row.append(modeRow, indexRow);
    eventRecurrenceWeekdays.before(row);
    mode.addEventListener('change', updateRecurrenceControls);
    index.addEventListener('change', updateRecurrenceControls);
    initializeIPSViewEventStatePicker(mode);
    initializeIPSViewEventStatePicker(index);

    return { row, mode, index };
}

function updateRecurrencePatternLabels(frequency, mode) {
    const controls = recurrencePatternControls();
    const absolute = controls.mode.querySelector('option[value="absolute"]');
    if (absolute) {
        absolute.textContent = t(frequency === 'yearly' ? 'Fixed date' : 'Fixed day of month');
    }
    controls.index.parentElement.classList.toggle('hidden', mode !== 'relative');
}

function selectDefaultRecurrenceWeekday(start) {
    if (!(start instanceof Date) || Number.isNaN(start.getTime())) return;
    const weekday = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][start.getDay()];
    const input = eventRecurrenceWeekdays.querySelector(`input[value="${weekday}"]`);
    if (input) input.checked = true;
}

function updateRecurrenceAvailability() {
    const calendar = selectedCalendarEntry();
    const editingSeries = Boolean(selectedEvent?.recurring) && selectedEvent?.writeScope === 'series';
    const editingFollowing = Boolean(selectedEvent?.recurring) && selectedEvent?.writeScope === 'following';
    const editingRecurringRange = editingSeries || editingFollowing;
    const editingSingle = selectedEvent !== null && !Boolean(selectedEvent?.recurring);
    const movingSingle = editingSingle
        && Number(calendar?.instanceId || 0) !== Number(selectedEvent?.calendarInstanceId || 0);
    const available = editingRecurringRange
        ? Boolean(editingSeries ? selectedEvent?.canUpdateSeries : selectedEvent?.canUpdateFollowing)
            && selectedEvent?.recurrenceEditable !== false
        : selectedEvent === null
            ? Boolean(calendar?.canWrite) && Boolean(calendar?.canCreateRecurrence)
            : editingSingle
                && selectedEvent?.recurrenceEditable !== false
                && eventCanUpdateOccurrence(selectedEvent)
                && Boolean(calendar?.canWrite)
                && Boolean(movingSingle ? calendar?.canCreateRecurrence : calendar?.canUpdateRecurrence);
    const canClearSeriesRecurrence = editingSeries
        && Boolean(calendar?.canUpdateRecurrence);
    setRecurrenceNoneOptionDisabled(
        editingRecurringRange && available && (!editingSeries || !canClearSeriesRecurrence)
    );
    eventRecurrenceRow.classList.toggle('hidden', !available);
    eventRecurrenceFrequency.disabled = !available;
    if (!available) eventRecurrenceFrequency.value = 'none';
    updateRecurrenceControls();
}

function updateRecurrenceControls() {
    const frequency = eventRecurrenceFrequency.value;
    const enabled = !eventRecurrenceFrequency.disabled && frequency !== 'none';
    eventRecurrenceOptions.classList.toggle('hidden', !enabled);

    const patternControls = recurrencePatternControls();
    const patternSupported = enabled
        && ['monthly', 'yearly'].includes(frequency)
        && Boolean(selectedCalendarEntry()?.canUpdateRecurrence);
    patternControls.row.classList.toggle('hidden', !patternSupported);
    if (!patternSupported) {
        patternControls.mode.value = 'absolute';
    }
    const patternMode = patternSupported ? patternControls.mode.value : 'absolute';
    updateRecurrencePatternLabels(frequency, patternMode);
    const relativePattern = patternSupported && patternMode === 'relative';
    eventRecurrenceWeekdays.classList.toggle('hidden', !enabled || (frequency !== 'weekly' && !relativePattern));

    const endMode = eventRecurrenceEndMode.value;
    const countVisible = enabled && endMode === 'count';
    const untilVisible = enabled && endMode === 'until';
    eventRecurrenceCountRow.classList.toggle('hidden', !countVisible);
    eventRecurrenceUntilRow.classList.toggle('hidden', !untilVisible);
    eventRecurrenceCount.disabled = !countVisible;
    eventRecurrenceUntil.disabled = !untilVisible;
    eventRecurrenceCount.required = countVisible;
    eventRecurrenceUntil.required = untilVisible;

    const interval = Math.max(1, Number(eventRecurrenceInterval.value) || 1);
    const units = {
        daily: interval === 1 ? 'Day' : 'Days',
        weekly: interval === 1 ? 'Week' : 'Weeks',
        monthly: interval === 1 ? 'Month' : 'Months',
        yearly: interval === 1 ? 'Year' : 'Years'
    };
    eventRecurrenceIntervalUnit.textContent = enabled ? t(units[frequency] || 'Days') : '';
    updateRecurrenceEndDateMinimum();
    synchronizeIPSViewEventStatePickers();
    updateEventBufferControls();
}

function updateRecurrenceEndDateMinimum() {
    const start = readInputDate(document.getElementById('event-start').value);
    if (!start) return;
    eventRecurrenceUntil.min = localDate(start);
    if (eventRecurrenceUntil.value && eventRecurrenceUntil.value < eventRecurrenceUntil.min) {
        eventRecurrenceUntil.value = eventRecurrenceUntil.min;
    }
}

function recurrenceEditorValue() {
    const editingSeries = Boolean(selectedEvent?.recurring) && selectedEvent?.writeScope === 'series';
    const editingFollowing = Boolean(selectedEvent?.recurring) && selectedEvent?.writeScope === 'following';
    const editingSingle = selectedEvent !== null && !Boolean(selectedEvent?.recurring);
    if ((selectedEvent !== null && !editingSeries && !editingFollowing && !editingSingle)
        || eventRecurrenceFrequency.disabled) return null;
    const frequency = eventRecurrenceFrequency.value;
    if (frequency === 'none') return null;

    const recurrence = {
        frequency: frequency.toUpperCase(),
        interval: Math.max(1, Math.min(999, Number(eventRecurrenceInterval.value) || 1)),
        endMode: eventRecurrenceEndMode.value
    };
    const patternControls = recurrencePatternControls();
    const relativePattern = ['monthly', 'yearly'].includes(frequency)
        && patternControls.mode.value === 'relative';
    if (relativePattern) {
        recurrence.patternMode = 'relative';
        recurrence.relativeIndex = patternControls.index.value;
    }
    if (frequency === 'weekly' || relativePattern) {
        let byDay = Array.from(eventRecurrenceWeekdays.querySelectorAll('input[type="checkbox"]:checked'))
            .map(input => input.value);
        if (!byDay.length) {
            const start = readInputDate(document.getElementById('event-start').value);
            if (start) byDay = [['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][start.getDay()]];
        }
        recurrence.byDay = byDay;
    }

    const currentStartDate = String(document.getElementById('event-start').value || '').slice(0, 10);
    if (frequency === 'weekly'
        && recurrencePatternContext?.frequency === 'WEEKLY'
        && recurrencePatternContext.weekStart) {
        recurrence.weekStart = recurrencePatternContext.weekStart;
    }
    if (!relativePattern
        && recurrencePatternContext?.frequency === recurrence.frequency
        && recurrencePatternContext.startDate === currentStartDate) {
        if (frequency === 'monthly' && recurrencePatternContext.dayOfMonth > 0) {
            recurrence.dayOfMonth = recurrencePatternContext.dayOfMonth;
        } else if (frequency === 'yearly') {
            if (recurrencePatternContext.dayOfMonth > 0) {
                recurrence.dayOfMonth = recurrencePatternContext.dayOfMonth;
            }
            if (recurrencePatternContext.month > 0) {
                recurrence.month = recurrencePatternContext.month;
            }
        }
    } else if (relativePattern
        && frequency === 'yearly'
        && recurrencePatternContext?.frequency === 'YEARLY'
        && recurrencePatternContext.startDate === currentStartDate
        && recurrencePatternContext.month > 0) {
        recurrence.month = recurrencePatternContext.month;
    }
    if (recurrencePatternContext?.recurrenceTimeZone) {
        recurrence.recurrenceTimeZone = recurrencePatternContext.recurrenceTimeZone;
    }

    if (recurrence.endMode === 'count') {
        recurrence.count = Math.max(1, Math.min(9999, Number(eventRecurrenceCount.value) || 1));
    } else if (recurrence.endMode === 'until') {
        recurrence.until = eventRecurrenceUntil.value;
    }

    return recurrence;
}

function updateRecurrenceWeekdayLabels() {
    const monday = new Date(2026, 7, 17);
    eventRecurrenceWeekdays.querySelectorAll('[data-weekday]').forEach(label => {
        const offset = Math.max(0, Math.min(6, Number(label.dataset.weekday) - 1));
        label.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
            .format(addDays(monday, offset));
    });
}

function setDialogEditable(editable, descriptionEditable = editable) {
    eventDialogEditable = editable;
    ['event-summary', 'event-all-day', 'event-start', 'event-end', 'event-location'].forEach(id => {
        document.getElementById(id).disabled = !editable;
    });
    document.getElementById('event-description').disabled = !descriptionEditable;
    document.getElementById('save-button').classList.toggle('hidden', !editable);
    updateTaskControls();
    updateRecurrenceAvailability();
    updateReminderControls();
    updateAnniversaryControls();
    updateEventStateControls();
    updateEventBufferControls();
    if (String(selectedEvent?.sourceType || '').trim().toLowerCase() === 'microsoft-todo') {
        ['event-all-day', 'event-end', 'event-location'].forEach(id => {
            document.getElementById(id).disabled = true;
        });
        eventTask.disabled = true;
        eventTaskRollForwardScope.disabled = true;
    }
}

function setDateInputs(start, end, allDay, allDayEndExclusive = false) {
    const startInput = document.getElementById('event-start');
    const endInput = document.getElementById('event-end');
    startInput.type = allDay ? 'date' : 'datetime-local';
    endInput.type = allDay ? 'date' : 'datetime-local';
    startInput.value = allDay ? localDate(start) : localDateTime(start);
    startInput.dataset.previousValue = startInput.value;
    const displayEnd = allDay && allDayEndExclusive && end > start ? addDays(end, -1) : end;
    endInput.value = allDay ? localDate(displayEnd) : localDateTime(displayEnd);
    startInput.ipsViewSync?.();
    endInput.ipsViewSync?.();
    updateEventBufferControls();
}

function updateEndFromStart() {
    const allDay = document.getElementById('event-all-day').checked;
    const startInput = document.getElementById('event-start');
    const endInput = document.getElementById('event-end');
    const start = readInputDate(startInput.value);
    if (!start) return;

    const previousStart = readInputDate(startInput.dataset.previousValue || '');
    let end;
    if (allDay) {
        end = start;
    } else {
        const currentEnd = readInputDate(endInput.value);
        const duration = previousStart && currentEnd
            ? currentEnd.getTime() - previousStart.getTime()
            : 0;
        // Preserve the current duration, including manual end edits and overnight events.
        end = new Date(start.getTime() + (duration > 0 ? duration : 60 * 60 * 1000));
    }

    endInput.value = allDay ? localDate(end) : localDateTime(end);
    startInput.dataset.previousValue = startInput.value;
    endInput.ipsViewSync?.();
    updateEventBufferControls();
}

function updateEventBufferControls() {
    const section = document.getElementById('event-buffers');
    const enabled = document.getElementById('event-buffers-enabled');
    const eligible = !selectedEvent
        && !document.getElementById('event-all-day').checked
        && !eventTask.checked
        && !eventAnniversaryType.value
        && eventRecurrenceFrequency.value === 'none';
    section.classList.toggle('hidden', !eligible);
    if (!eligible) enabled.checked = false;
    document.getElementById('event-buffers-options').classList.toggle('hidden', !eligible || !enabled.checked);
    const localCalendar = Boolean(selectedCalendarEntry()?.localCalendar);
    document.getElementById('event-buffer-storage-row').classList.toggle('hidden', localCalendar);
    if (localCalendar) document.getElementById('event-buffer-storage').value = 'provider';
    document.getElementById('event-buffer-storage-note').classList.toggle('hidden',
        localCalendar || document.getElementById('event-buffer-storage').value !== 'local');
    const start = readInputDate(document.getElementById('event-start').value);
    const end = readInputDate(document.getElementById('event-end').value);
    for (const side of ['before', 'after']) {
        const checked = document.getElementById(`event-buffer-${side}`).checked;
        const minutesInput = document.getElementById(`event-buffer-${side}-minutes`);
        const titleInput = document.getElementById(`event-buffer-${side}-title`);
        minutesInput.disabled = !eligible || !enabled.checked || !checked;
        titleInput.disabled = minutesInput.disabled;
        const minutes = Number(minutesInput.value);
        const preview = document.getElementById(`event-buffer-${side}-preview`);
        const valid = eligible && enabled.checked && checked && start && end && end > start
            && Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440;
        if (!valid) {
            preview.textContent = '';
            continue;
        }
        const first = side === 'before' ? new Date(start.getTime() - minutes * 60000) : end;
        const last = side === 'before' ? start : new Date(end.getTime() + minutes * 60000);
        preview.textContent = `${localDateTime(first).replace('T', ' ')} – ${localDateTime(last).replace('T', ' ')}`;
    }
}

function selectedEventBuffers() {
    if (!document.getElementById('event-buffers-enabled').checked) return null;
    const buffers = {};
    for (const side of ['before', 'after']) {
        if (!document.getElementById(`event-buffer-${side}`).checked) continue;
        const minutesInput = document.getElementById(`event-buffer-${side}-minutes`);
        const titleInput = document.getElementById(`event-buffer-${side}-title`);
        if (!minutesInput.reportValidity() || !titleInput.value.trim()) {
            if (!titleInput.value.trim()) showToast(t('Buffer title is required.'), 'error');
            return false;
        }
        buffers[side] = { minutes: Number(minutesInput.value), summary: titleInput.value.trim() };
    }
    if (!Object.keys(buffers).length) {
        showToast(t('Select at least one adjacent appointment.'), 'error');
        return false;
    }
    return buffers;
}

function updateDialogColor() {
    const instanceId = Number(eventCalendarInput.value);
    const calendar = calendarState.calendars.find(entry => entry.instanceId === instanceId);
    document.getElementById('dialog-color').style.background = safeColor(calendar?.color);
}

function updateSaveButtonLabel() {
    const targetCalendarInstanceId = Number(eventCalendarInput.value);
    const moving = selectedEvent
        && targetCalendarInstanceId > 0
        && targetCalendarInstanceId !== Number(selectedEvent.calendarInstanceId);
    document.getElementById('save-button').textContent = t(moving ? 'Move' : 'Save');
}

eventForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!commitIPSViewDateSegments()) return;
    const allDay = document.getElementById('event-all-day').checked;
    const calendarInstanceId = Number(eventCalendarInput.value);
    const sourceCalendarInstanceId = Number(selectedEvent?.calendarInstanceId || 0);
    const moving = Boolean(selectedEvent) && calendarInstanceId !== sourceCalendarInstanceId;
    const targetCalendar = calendarEntryByInstanceId(calendarInstanceId);
    const microsoftTodo = eventTask.checked && selectedCalendarUsesMicrosoftTodo();
    const eventData = {
        summary: document.getElementById('event-summary').value.trim(),
        description: document.getElementById('event-description').value.trim(),
        location: document.getElementById('event-location').value.trim(),
        task: eventTask.checked,
        taskCompleted: eventTask.checked && eventTaskCompleted.checked,
        taskRollForwardScope: eventTask.checked ? (microsoftTodo ? 'disabled' : eventTaskRollForwardScope.value) : 'occurrence',
        taskFollowPlanned: eventTask.checked && !microsoftTodo && eventTaskRollForwardScope.value === 'following',
        allDay,
        start: inputDateValue(document.getElementById('event-start').value, allDay),
        end: inputDateValue(document.getElementById('event-end').value, allDay, allDay)
    };
    if (microsoftTodo) delete eventData.location;
    const anniversaryChange = anniversaryEditorChange();
    if (anniversaryChange) {
        eventData.anniversaryType = anniversaryChange.enabled ? anniversaryChange.type : '';
        eventData.anniversaryDate = anniversaryChange.enabled ? anniversaryChange.date : '';
        if (anniversaryChange.enabled) {
            eventData.allDay = true;
            eventData.start = anniversaryChange.date;
            const anniversaryStart = readInputDate(anniversaryChange.date);
            eventData.end = anniversaryStart ? localDate(addDays(anniversaryStart, 1)) : '';
            eventData.recurrence = anniversaryRecurrence();
        }
    }
    const reminder = reminderEditorValue();
    if (reminder) {
        eventData.reminder = reminder;
    }
    const editingSeries = Boolean(selectedEvent?.recurring) && selectedEvent?.writeScope === 'series';
    const editingFollowing = Boolean(selectedEvent?.recurring) && selectedEvent?.writeScope === 'following';
    const recurrence = recurrenceEditorValue();
    if (recurrence && !(anniversaryChange?.enabled)) {
        eventData.recurrence = recurrence;
    } else if (!anniversaryChange?.enabled && editingSeries
        && !eventRecurrenceFrequency.disabled
        && eventRecurrenceFrequency.value === 'none'
        && Boolean(selectedCalendarEntry()?.canUpdateRecurrence)) {
        eventData.recurrence = null;
    }
    const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const timezone = String(
        selectedEvent?.timezone || importedIcsTimezone || selectedCalendarEntry()?.timezone || browserTimezone
    ).trim();
    if (timezone && (!allDay || recurrence || editingSeries || editingFollowing)) {
        eventData.timezone = timezone;
    }
    if (!calendarInstanceId || !eventData.summary || !eventData.start || !eventData.end) return;
    const buffers = !selectedEvent ? selectedEventBuffers() : null;
    if (buffers === false) return;
    const selectedAnniversaryType = annualEventType(selectedEvent);
    if (moving && selectedAnniversaryType && ['series', 'following'].includes(selectedEvent?.writeScope)) {
        eventData.anniversaryType = selectedAnniversaryType;
        eventData.anniversaryDate = annualEventDate(selectedEvent);
        eventData.allDay = true;
        eventData.recurrence = anniversaryRecurrence();
    }
    appendEventStateChanges(eventData, targetCalendar, moving, Boolean(eventData.allDay));
    if (selectedEvent?.onlineMeeting && !moving) delete eventData.description;

    const action = moving ? 'MoveEvent' : (selectedEvent ? 'UpdateEvent' : 'CreateEvent');
    const finalAction = buffers ? 'CreateEventWithBuffers' : action;
    const value = moving
        ? {
            sourceCalendarInstanceId,
            targetCalendarInstanceId: calendarInstanceId,
            sourceEvent: {
                uid: selectedEvent.uid,
                resourceUrl: selectedEvent.resourceUrl,
                etag: selectedEvent.etag,
                reminder: selectedEvent.reminder || null,
                anniversaryType: annualEventType(selectedEvent),
                anniversaryDate: annualEventDate(selectedEvent),
                ...recurrencePayload(selectedEvent)
            },
            event: eventData
        }
        : (selectedEvent
            ? {
                calendarInstanceId,
                event: {
                    uid: selectedEvent.uid,
                    resourceUrl: selectedEvent.resourceUrl,
                    etag: selectedEvent.etag,
                    ...microsoftTodoIdentity(selectedEvent),
                    ...recurrencePayload(selectedEvent),
                    changes: eventData
                }
            }
            : { calendarInstanceId, event: eventData });
    if (buffers) {
        value.buffers = buffers;
        value.mode = document.getElementById('event-buffer-mode').value;
        value.storage = document.getElementById('event-buffer-storage').value;
    }

    releaseAgendaScrollWorkflowAfterState();
    if (await sendAction(finalAction, value)) {
        eventDialog.close();
    } else {
        cancelAgendaScrollWorkflowRelease();
    }
});

icsImportFile.addEventListener('change', async () => {
    const file = icsImportFile.files?.[0] || null;
    if (!file) return;
    icsImportFile.disabled = true;
    icsImportButton.setAttribute('aria-disabled', 'true');
    try {
        await importIcsFile(file);
        showToast(icsImportText('ICS event imported.'), 'success');
    } catch (error) {
        showToast(error instanceof Error ? error.message : icsImportText('The selected file is not a valid single-event ICS file.'), 'error');
    } finally {
        icsImportFile.disabled = false;
        icsImportButton.setAttribute('aria-disabled', 'false');
        icsImportFile.value = '';
    }
});

document.getElementById('delete-button').addEventListener('click', () => requestDelete(eventDialog));

document.getElementById('event-start').addEventListener('change', () => {
    updateEndFromStart();
    updateRecurrenceEndDateMinimum();
});
document.getElementById('event-end').addEventListener('change', updateEventBufferControls);
document.getElementById('event-buffers-enabled').addEventListener('change', updateEventBufferControls);
document.getElementById('event-buffer-storage').addEventListener('change', updateEventBufferControls);
for (const side of ['before', 'after']) {
    document.getElementById(`event-buffer-${side}`).addEventListener('change', updateEventBufferControls);
    document.getElementById(`event-buffer-${side}-minutes`).addEventListener('input', updateEventBufferControls);
}

document.getElementById('event-all-day').addEventListener('change', event => {
    const start = readInputDate(document.getElementById('event-start').value) || new Date();
    let end = readInputDate(document.getElementById('event-end').value) || addDays(start, 1);
    if (event.target.checked) {
        if (end < start) end = start;
    } else if (end <= start) {
        end = new Date(start.getTime() + 60 * 60 * 1000);
    }
    setDateInputs(start, end, event.target.checked);
    updateEventStateDefaults();
});
eventTask.addEventListener('change', () => {
    if (!eventTask.checked) {
        eventTaskCompleted.checked = false;
        eventTaskRollForwardScope.value = 'occurrence';
    }
    updateTaskControls();
    updateReminderControls();
    updateRecurrenceAvailability();
    updateAnniversaryControls();
    updateEventStateDefaults();
    updateEventBufferControls();
});
eventTaskRollForwardScope.addEventListener('change', updateTaskMoveNote);
eventCalendarInput.addEventListener('change', () => {
    updateDialogColor();
    updateSaveButtonLabel();
    updateRecurrenceAvailability();
    resolveDefaultReminderForCalendarMove();
    updateReminderControls();
    updateTaskControls();
    updateAnniversaryControls();
    updateEventStateDefaults();
    updateEventBufferControls();
});
eventStatusInput.addEventListener('change', () => {
    eventStatusEdited = true;
});
eventAvailabilityInput.addEventListener('change', () => {
    eventAvailabilityEdited = true;
});
eventAnniversaryType.addEventListener('change', () => {
    if (eventAnniversaryType.value) {
        eventTask.checked = false;
        eventTaskCompleted.checked = false;
        updateTaskControls();
    }
    updateRecurrenceAvailability();
    if (eventAnniversaryType.value) {
        if (!eventAnniversaryDate.value) eventAnniversaryDate.value = suggestedAnniversaryDate();
        syncAnniversarySchedule();
    }
    updateAnniversaryControls();
    updateEventStateDefaults();
    updateEventBufferControls();
});
eventAnniversaryDate.addEventListener('change', () => {
    syncAnniversarySchedule();
    updateAnniversaryControls();
});
eventReminderMode.addEventListener('change', () => {
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventReminderValue.addEventListener('input', () => {
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventReminderUnit.addEventListener('change', () => {
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventReminderAddButton.addEventListener('click', () => {
    if (reminderEditorEntries().length >= maxReminderCount()) return;
    appendReminderEditorEntry(nextReminderDefaultMinutes());
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventReminderExtraList.addEventListener('click', event => {
    const button = event.target.closest('[data-reminder-remove]');
    if (!button) return;
    button.closest('.reminder-extra-entry')?.remove();
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventReminderExtraList.addEventListener('input', () => {
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventReminderExtraList.addEventListener('change', () => {
    reminderDefaultResolvedForMove = false;
    updateReminderControls();
});
eventRecurrenceFrequency.addEventListener('change', () => {
    const controls = recurrencePatternControls();
    const frequency = eventRecurrenceFrequency.value.toUpperCase();
    if (!recurrencePatternContext || recurrencePatternContext.frequency !== frequency) {
        controls.mode.value = 'absolute';
        controls.index.value = 'first';
    } else {
        controls.mode.value = recurrencePatternContext.patternMode;
        controls.index.value = recurrencePatternContext.relativeIndex;
    }
    updateRecurrenceControls();
    updateTaskControls();
});
eventRecurrenceInterval.addEventListener('input', updateRecurrenceControls);
eventRecurrenceEndMode.addEventListener('change', updateRecurrenceControls);
eventCalendarTrigger.addEventListener('click', event => {
    event.stopPropagation();
    toggleCalendarPicker();
});
eventCalendarTrigger.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openCalendarPicker(true);
    } else if (event.key === 'Escape') {
        closeCalendarPicker();
    }
});
document.addEventListener('click', event => {
    if (!eventCalendarPicker.contains(event.target)) closeCalendarPicker();
    const statePicker = event.target instanceof Element
        ? event.target.closest('.event-state-picker')
        : null;
    if (!statePicker) closeIPSViewEventStatePickers();
});
eventDialog.addEventListener('cancel', event => {
    if (!eventCalendarOptions.classList.contains('hidden')) {
        event.preventDefault();
        closeCalendarPicker();
        eventCalendarTrigger.focus();
        return;
    }
    const openStatePicker = Array.from(ipsViewEventStatePickers.entries())
        .find(([, picker]) => !picker.options.classList.contains('hidden'));
    if (openStatePicker) {
        event.preventDefault();
        closeIPSViewEventStatePicker(openStatePicker[0]);
        openStatePicker[1].trigger.focus();
    }
});
eventDialog.addEventListener('close', () => {
    clearPickerMousePosition();
    scrollDiagnosticsCleanup?.();
    closeCalendarPicker();
    closeIPSViewEventStatePickers();
    if (eventDialogLoadingMode === 'provider') {
        pendingEventEdit = null;
        pendingSeriesEdit = null;
    }
    setEventDialogLoading();
    endEventEditing();
    restorePreservedAgendaScrollPosition();
    applyDeferredCalendarState();
    if (!releaseAgendaScrollPositionAfterState
        && ['create', 'edit', 'delete'].includes(agendaScrollWorkflow)) {
        clearAgendaScrollWorkflow(true);
    }
    requestIPSViewStateRefresh();
});
eventDetailsDialog.addEventListener('close', () => {
    resetAttachmentDetails();
    restorePreservedAgendaScrollPosition();
    applyDeferredCalendarState();
    if (!releaseAgendaScrollPositionAfterState
        && ['details', 'delete'].includes(agendaScrollWorkflow)) {
        clearAgendaScrollWorkflow(true);
    }
});
document.getElementById('details-close').addEventListener('click', () => eventDetailsDialog.close());
document.getElementById('details-close-button').addEventListener('click', () => eventDetailsDialog.close());
document.getElementById('details-provider-button').addEventListener('click', openProviderEvent);
eventAttachmentsLoadButton.addEventListener('click', () => void loadSelectedEventAttachments());
eventAttachmentsAddButton.addEventListener('click', () => {
    eventAttachmentsFileInput.value = '';
    eventAttachmentsFileInput.click();
});
eventAttachmentsFileInput.addEventListener('change', () => void uploadSelectedAttachment());
document.getElementById('attachment-delete-confirm-close').addEventListener('click', () => attachmentDeleteConfirmDialog.close());
document.getElementById('attachment-delete-confirm-cancel').addEventListener('click', () => attachmentDeleteConfirmDialog.close());
attachmentDeleteConfirmButton.addEventListener('click', () => void confirmAttachmentDelete());
attachmentDeleteConfirmDialog.addEventListener('close', () => { pendingAttachmentDelete = null; });
document.getElementById('details-edit-button').addEventListener('click', () => requestEdit(eventDetailsDialog));
document.getElementById('details-task-toggle-button').addEventListener('click', toggleSelectedTaskCompletion);
document.getElementById('edit-scope-close').addEventListener('click', () => editScopeDialog.close());
document.getElementById('edit-scope-cancel').addEventListener('click', () => editScopeDialog.close());
editScopeConfirmButton.addEventListener('click', confirmEditScope);
editScopeDialog.addEventListener('close', () => {
    editScopeSourceDialog = null;
    restorePreservedAgendaScrollPosition();
    applyDeferredCalendarState();
});
document.getElementById('details-delete-button').addEventListener('click', () => requestDelete(eventDetailsDialog));
document.getElementById('delete-confirm-close').addEventListener('click', () => deleteConfirmDialog.close());
document.getElementById('delete-confirm-cancel').addEventListener('click', () => deleteConfirmDialog.close());
deleteConfirmButton.addEventListener('click', confirmDeleteEvent);
deleteConfirmDialog.addEventListener('close', () => {
    deleteSourceDialog = null;
    restorePreservedAgendaScrollPosition();
    applyDeferredCalendarState();
});
document.getElementById('day-events-close').addEventListener('click', () => dayEventsDialog.close());
document.getElementById('day-events-close-button').addEventListener('click', () => dayEventsDialog.close());
document.getElementById('day-events-create-button').addEventListener('click', () => {
    const day = selectedDayEventsDate;
    dayEventsDialog.close();
    if (day) openNewEvent(day);
});
document.getElementById('dialog-close').addEventListener('click', () => eventDialog.close());
document.getElementById('cancel-button').addEventListener('click', () => eventDialog.close());
document.getElementById('add-button').addEventListener('click', openNewEvent);
configureFullscreenButton();
viewSelectorButton.addEventListener('click', openViewSelector);
document.getElementById('view-selector-close').addEventListener('click', () => viewSelectorDialog.close());
document.getElementById('view-selector-close-button').addEventListener('click', () => viewSelectorDialog.close());
viewSelectorDialog.addEventListener('close', () => viewSelectorButton.setAttribute('aria-expanded', 'false'));
document.getElementById('calendar-filter-button').addEventListener('click', openCalendarFilter);
document.getElementById('calendar-filter-close').addEventListener('click', () => calendarFilterDialog.close());
document.getElementById('calendar-filter-cancel').addEventListener('click', () => calendarFilterDialog.close());
document.getElementById('calendar-filter-all').addEventListener('click', () => setPendingCalendarFilter(true));
document.getElementById('calendar-filter-none').addEventListener('click', () => setPendingCalendarFilter(false));
document.getElementById('calendar-filter-apply').addEventListener('click', applyCalendarFilter);
document.getElementById('refresh-button').addEventListener('click', () => sendAction('Refresh', true));
document.getElementById('today-button').addEventListener('click', () => {
    cursorDate = clampCursorDate(startOfDay(new Date()));
    persistClientViewState();
    render();
});
document.getElementById('previous-button').addEventListener('click', () => navigate(-1));
document.getElementById('next-button').addEventListener('click', () => navigate(1));
document.querySelectorAll('.view-selector-option').forEach(button => button.addEventListener('click', () => {
    selectCalendarView(button.dataset.view, true);
}));
window.addEventListener('resize', () => {
    updateEventDialogViewportBounds();
    if (activeView === 'month') {
        scheduleMonthEventLayout();
    } else if (activeView === 'week' || activeView === 'workWeek') {
        render();
        return;
    }
    updateSwipeNavigationMode();
});
try {
    window.parent?.addEventListener('resize', updateEventDialogViewportBounds);
    window.parent?.addEventListener('scroll', updateEventDialogViewportBounds, true);
    window.parent?.visualViewport?.addEventListener('resize', updateEventDialogViewportBounds);
    window.parent?.visualViewport?.addEventListener('scroll', updateEventDialogViewportBounds);
} catch (_) {
    // Standalone mode and cross-origin hosts use the CSS viewport fallback.
}
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') return;
    void ensureVisibleRangeLoaded();
    requestIPSViewStateRefresh();
});
document.addEventListener('wheel', containWheelInsideTile, { capture: true, passive: false });
window.addEventListener('pointermove', rememberPickerMousePosition, { capture: true, passive: true });
window.addEventListener('blur', clearPickerMousePosition);
document.documentElement.addEventListener('pointerleave', clearPickerMousePosition);
// Temporary, opt-in diagnostics for embedded IPSView hosts without devtools.
eventDialog.querySelector('#dialog-title')?.addEventListener('dblclick', toggleScrollDiagnostics);
let pickerTouchScroll = null;
document.addEventListener('touchstart', beginPickerTouchScroll, { capture: true, passive: true });
document.addEventListener('touchmove', movePickerTouchScroll, { capture: true, passive: false });
document.addEventListener('touchend', endPickerTouchScroll, { capture: true, passive: true });
document.addEventListener('touchcancel', endPickerTouchScroll, { capture: true, passive: true });
content.addEventListener('pointerdown', beginSwipeNavigation);
content.addEventListener('pointerup', finishSwipeNavigation);
content.addEventListener('pointercancel', cancelSwipeNavigation);
content.addEventListener('click', suppressClickAfterSwipe, true);

function calendarViewRequiresHorizontalPan() {
    return swipeNavigationViews.has(activeView)
        && content.scrollWidth > content.clientWidth + 1;
}

function updateSwipeNavigationMode() {
    if (!swipeNavigationViews.has(activeView)) {
        content.style.touchAction = 'auto';
        return;
    }

    content.style.touchAction = calendarViewRequiresHorizontalPan()
        ? 'pan-x pan-y'
        : 'pan-y';
}

function beginSwipeNavigation(event) {
    if (!swipeNavigationViews.has(activeView)
        || calendarViewRequiresHorizontalPan()
        || !event.isPrimary
        || !['touch', 'pen'].includes(event.pointerType)
        || calendarDialogIsOpen()
        || swipeNavigationTargetIsInteractive(event.target)) {
        return;
    }

    swipeGesture = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY
    };
    content.setPointerCapture?.(event.pointerId);
}

function finishSwipeNavigation(event) {
    if (!swipeGesture || event.pointerId !== swipeGesture.pointerId) return;

    const deltaX = event.clientX - swipeGesture.startX;
    const deltaY = event.clientY - swipeGesture.startY;
    cancelSwipeNavigation(event);

    if (Math.abs(deltaX) < swipeMinimumDistance
        || Math.abs(deltaX) < Math.abs(deltaY) * swipeAxisRatio) {
        return;
    }

    suppressSwipeClickUntil = Date.now() + 500;
    event.preventDefault();
    navigate(deltaX < 0 ? 1 : -1);
}

function cancelSwipeNavigation(event = null) {
    if (!swipeGesture) return;
    const pointerId = swipeGesture.pointerId;
    swipeGesture = null;
    if (event && content.hasPointerCapture?.(pointerId)) {
        content.releasePointerCapture?.(pointerId);
    }
}

function suppressClickAfterSwipe(event) {
    if (Date.now() > suppressSwipeClickUntil) return;
    suppressSwipeClickUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
}

function swipeNavigationTargetIsInteractive(target) {
    return target instanceof Element
        && Boolean(target.closest('button, a, input, select, textarea, label, .week-event, [role="button"], [contenteditable="true"]'));
}

function calendarDialogIsOpen() {
    return [
        eventDialog,
        eventDetailsDialog,
        attachmentDeleteConfirmDialog,
        editScopeDialog,
        deleteConfirmDialog,
        dayEventsDialog,
        viewSelectorDialog,
        calendarFilterDialog
    ].some(dialog => dialog.open);
}

function toggleScrollDiagnostics() {
    if (scrollDiagnosticsCleanup) {
        scrollDiagnosticsCleanup();
        return;
    }
    if (calendarVisualization.mode !== 'ipsview' || !eventDialog.open) return;
    const header = eventDialog.querySelector('.dialog-header');
    if (!header) return;
    const panel = document.createElement('pre');
    panel.className = 'scroll-diagnostics';
    header.appendChild(panel);
    const counts = { wheel: 0, mousewheel: 0, scroll: 0 };
    const lines = [];
    let active = true;
    let hoveredList = null;
    let pointer = 'unknown';
    const position = element => element
        ? `${Math.round(element.scrollTop)}/${Math.max(0, element.scrollHeight - element.clientHeight)}`
        : '-';
    const render = () => {
        if (!active) return;
        panel.textContent = `OC scroll diagnostic 3 | wheel=${counts.wheel} legacy=${counts.mousewheel} scroll=${counts.scroll}\n`
            + `pointer=${pointer} list=${position(hoveredList)} form=${position(eventDialog.querySelector('.dialog-layout'))}\n`
            + lines.join('\n');
    };
    const record = line => {
        lines.push(line);
        if (lines.length > 4) lines.shift();
        render();
    };
    const onPointer = event => {
        hoveredList = pickerScrollTarget(event);
        pointer = `${Math.round(event.clientX)},${Math.round(event.clientY)} ${hoveredList ? 'list' : 'outside'}`;
        render();
    };
    const onWheel = event => {
        const type = event.type === 'mousewheel' ? 'mousewheel' : 'wheel';
        counts[type] += 1;
        const list = pickerScrollTarget(event);
        const before = position(list);
        const point = pickerHitTestPoint(event);
        const hit = Number.isFinite(point.clientX) && Number.isFinite(point.clientY)
            ? document.elementFromPoint?.(point.clientX, point.clientY) : null;
        const label = `${type}#${counts[type]} target=${event.target?.tagName || 'non-element'} list=${Boolean(list)}`;
        record(`${label} xy=${event.clientX},${event.clientY} used=${point.clientX},${point.clientY} hit=${hit?.tagName || '-'} dy=${event.deltaY ?? event.wheelDelta ?? 0} mode=${event.deltaMode ?? '-'} cancel=${event.cancelable}`);
        requestAnimationFrame(() => {
            if (!active) return;
            record(`${label} prevented=${event.defaultPrevented} list=${position(list)} (was ${before})`);
        });
    };
    const onScroll = event => {
        counts.scroll += 1;
        const target = event.target;
        const area = target === eventDialog.querySelector('.dialog-layout') ? 'form'
            : pickerScrollTarget(event) ? 'list' : 'other';
        record(`scroll ${area}=${position(target)}`);
    };
    // Observe on window before the document-level wheel handler; never cancel or redirect input.
    const listeners = [['wheel', onWheel], ['mousewheel', onWheel], ['pointermove', onPointer], ['scroll', onScroll]];
    listeners.forEach(([type, handler]) => window.addEventListener(type, handler, { capture: true, passive: true }));
    scrollDiagnosticsCleanup = () => {
        active = false;
        listeners.forEach(([type, handler]) => window.removeEventListener(type, handler, true));
        panel.remove();
        scrollDiagnosticsCleanup = null;
    };
    render();
}

function clearPickerMousePosition() {
    pickerMousePosition = null;
}

function rememberPickerMousePosition(event) {
    if (event.pointerType !== 'mouse' || !eventDialog.open
        || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) {
        clearPickerMousePosition();
        return;
    }
    pickerMousePosition = {clientX: event.clientX, clientY: event.clientY};
}

function pickerHitTestPoint(event) {
    // IPSView can deliver wheel input to the dialog with (0, 0) instead of
    // the mouse coordinates. Resolve against the last real mouse movement.
    if (['wheel', 'mousewheel'].includes(event.type) && eventDialog.open
        && event.target === eventDialog && event.clientX === 0 && event.clientY === 0
        && pickerMousePosition) return pickerMousePosition;
    return event;
}

function pickerScrollTarget(event) {
    // Embedded hosts can retarget an event; prefer its original DOM path.
    const targets = typeof event.composedPath === 'function' ? event.composedPath() : [];
    targets.push(event.target);
    for (const target of targets) {
        const element = target instanceof Element ? target : target?.parentElement;
        const list = element?.closest?.('.calendar-picker-options');
        if (list) return list;
    }
    // Some embedded hosts report DIALOG as the wheel target, with no list in
    // the composed path. Use viewport coordinates to resolve the visible hit.
    // Touch retains its existing gesture target.
    if (['wheel', 'mousewheel', 'pointermove'].includes(event.type)
        && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
        const point = pickerHitTestPoint(event);
        const hit = document.elementFromPoint?.(point.clientX, point.clientY);
        return hit?.closest?.('.calendar-picker-options') || null;
    }
    return null;
}

function beginPickerTouchScroll(event) {
    pickerTouchScroll = null;
    if (event.touches.length !== 1) return;
    const target = pickerScrollTarget(event);
    if (!target) return;
    const touch = event.touches[0];
    pickerTouchScroll = { target, identifier: touch.identifier, y: touch.clientY };
}

function movePickerTouchScroll(event) {
    if (!pickerTouchScroll) return;
    if (event.touches.length !== 1 || !event.cancelable) {
        pickerTouchScroll = null;
        return;
    }
    const touch = event.touches[0];
    if (touch.identifier !== pickerTouchScroll.identifier) return;
    // Keep the gesture in the list, including at its upper and lower limits.
    pickerTouchScroll.target.scrollTop += pickerTouchScroll.y - touch.clientY;
    pickerTouchScroll.y = touch.clientY;
    event.preventDefault();
    event.stopImmediatePropagation();
}

function endPickerTouchScroll() {
    pickerTouchScroll = null;
}

function containWheelInsideTile(event) {
    if (event.ctrlKey) return;

    const calendarOptionList = pickerScrollTarget(event);
    const openDialog = [attachmentDeleteConfirmDialog, eventDialog, eventDetailsDialog, editScopeDialog, deleteConfirmDialog, dayEventsDialog, viewSelectorDialog, calendarFilterDialog]
        .find(dialog => dialog.open);
    const scrollTarget = calendarOptionList
        || openDialog?.querySelector(openDialog === eventDialog ? '.dialog-layout' : '.dialog-body')
        || content;
    const factor = event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : (event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? scrollTarget.clientHeight : 1);
    const deltaX = event.deltaX * factor;
    const deltaY = event.deltaY * factor;

    if (event.shiftKey && deltaX === 0) {
        scrollTarget.scrollLeft += deltaY;
    } else {
        scrollTarget.scrollLeft += deltaX;
        scrollTarget.scrollTop += deltaY;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
}

function visibleViewRange() {
    let start;
    let end;

    if (activeView === 'month') {
        const firstMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
        const monthCount = viewPeriod('month');
        const monthAfterLast = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + monthCount, 1);
        if (calendarState.settings.showMonthOverflowDays === true) {
            const lastMonth = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + monthCount - 1, 1);
            start = monthGridRange(firstMonth).start;
            end = monthGridRange(lastMonth).end;
        } else {
            start = firstMonth;
            end = monthAfterLast;
        }
    } else if (activeView === 'week' || activeView === 'workWeek') {
        const days = weekViewDays(activeView === 'workWeek');
        start = startOfDay(days[0] || startOfWeek(cursorDate));
        end = addDays(startOfDay(days[days.length - 1] || start), 1);
    } else if (activeView === 'threeDays') {
        const days = getVisibleDays(cursorDate, viewPeriod('threeDays'));
        start = startOfDay(days[0] || cursorDate);
        end = addDays(startOfDay(days[days.length - 1] || cursorDate), 1);
    } else {
        start = startOfDay(cursorDate);
        end = addDays(start, viewPeriod(activeView === 'list' ? 'list' : 'agenda'));
    }

    return {
        start: Math.floor(start.getTime() / 1000),
        end: Math.floor(end.getTime() / 1000)
    };
}

function visualizationRangeSignature(range) {
    if (!range || typeof range !== 'object') return '';
    const start = Number(range.start || 0);
    const end = Number(range.end || 0);
    return start > 0 && end > start ? `${start}:${end}` : '';
}

function visualizationRangePageSignature(range, offset = 0) {
    const signature = visualizationRangeSignature(range);
    if (signature === '') return '';
    return `${signature}@${Math.max(0, Math.floor(Number(offset) || 0))}`;
}

function calendarRangeCovers(loadedRange, requestedRange) {
    if (!loadedRange || typeof loadedRange !== 'object'
        || !requestedRange || typeof requestedRange !== 'object') {
        return false;
    }

    const loadedStart = Number(loadedRange.start || 0);
    const loadedEnd = Number(loadedRange.end || 0);
    const requestedStart = Number(requestedRange.start || 0);
    const requestedEnd = Number(requestedRange.end || 0);
    return loadedStart > 0
        && loadedEnd > loadedStart
        && requestedStart > 0
        && requestedEnd > requestedStart
        && loadedStart <= requestedStart
        && loadedEnd >= requestedEnd;
}

function calendarStateBelongsToThisClient(state, containsPendingEditPayload = false) {
    if (!initialized || containsPendingEditPayload) return true;

    const containsEditPayload = Boolean(state?.eventEdit && typeof state.eventEdit === 'object')
        || Boolean(state?.seriesEdit && typeof state.seriesEdit === 'object');
    if (containsEditPayload) return false;

    const incomingRange = state?.eventRange && typeof state.eventRange === 'object'
        ? state.eventRange
        : null;
    const incomingRangeSignature = visualizationRangeSignature(incomingRange);
    if (incomingRangeSignature === '') {
        return visualizationRangeSignature(calendarState.eventRange) === '';
    }

    const incomingOffset = Math.max(0, Math.floor(Number(incomingRange?.offset) || 0));
    const incomingPageSignature = visualizationRangePageSignature(incomingRange, incomingOffset);
    if (pendingRangeRequestSignature !== '' && incomingPageSignature === pendingRangeRequestSignature) {
        return true;
    }

    return calendarRangeCovers(incomingRange, visibleViewRange());
}

function loadedRangeCovers(range) {
    const loadedRange = calendarState.eventRange;
    return loadedRange?.hasMore !== true && calendarRangeCovers(loadedRange, range);
}

async function ensureVisibleRangeLoaded(force = false) {
    if (!initialized || eventEditingActive || document.visibilityState === 'hidden') return;
    if (!hasActionBridge()) {
        if (isNativeVisualization()) scheduleVisibleRangeRetry(force);

        return;
    }

    const range = visibleViewRange();
    const signature = visualizationRangeSignature(range);
    if (signature === '') return;

    if (isNativeVisualization() && typeof requestAction !== 'function') {
        scheduleVisibleRangeRetry(force);
        return;
    }

    cancelVisibleRangeRetry();
    const loadedRange = calendarState.eventRange;
    const loadedSignature = visualizationRangeSignature(loadedRange);
    if (!force && loadedSignature === signature && loadedRange?.hasMore === true) {
        const nextOffset = Math.max(0, Math.floor(Number(loadedRange.nextOffset) || 0));
        if (nextOffset > 0) {
            await requestVisibleRangePage(range, nextOffset);
            return;
        }
    }
    if (!force && loadedRangeCovers(range)) return;

    await requestVisibleRangePage(range, 0, force);
}

async function requestVisibleRangePage(range, offset, force = false) {
    const requestSignature = visualizationRangePageSignature(range, offset);
    if (requestSignature === '' || pendingRangeRequestSignature === requestSignature) return;

    pendingRangeRequestSignature = requestSignature;
    const success = await sendAction('LoadRange', {
        _viewRange: range,
        _eventOffset: Math.max(0, Math.floor(Number(offset) || 0))
    });
    if (!success && pendingRangeRequestSignature === requestSignature) {
        pendingRangeRequestSignature = '';
        scheduleVisibleRangeRetry(force);
    }
}

function scheduleVisibleRangeRetry(force = false) {
    visibleRangeRetryForce = visibleRangeRetryForce || force;
    if (visibleRangeRetryTimer !== null || visibleRangeRetryAttempts >= visibleRangeRetryMaxAttempts) return;

    visibleRangeRetryTimer = window.setTimeout(() => {
        visibleRangeRetryTimer = null;
        visibleRangeRetryAttempts += 1;
        const retryForce = visibleRangeRetryForce;
        visibleRangeRetryForce = false;
        void ensureVisibleRangeLoaded(retryForce);
    }, visibleRangeRetryDelayMilliseconds);
}

function cancelVisibleRangeRetry() {
    if (visibleRangeRetryTimer !== null) {
        window.clearTimeout(visibleRangeRetryTimer);
        visibleRangeRetryTimer = null;
    }
    visibleRangeRetryAttempts = 0;
    visibleRangeRetryForce = false;
}

function actionValueWithViewRange(value) {
    const range = visibleViewRange();
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        return Object.prototype.hasOwnProperty.call(value, '_viewRange')
            ? { ...value }
            : { ...value, _viewRange: range };
    }

    return { _value: value, _viewRange: range };
}

function configuredCursorDateBounds() {
    const today = startOfDay(new Date());
    const configuredPastDays = Number(calendarState.settings.pastDays);
    const configuredFutureDays = Number(calendarState.settings.futureDays);
    const pastDays = Number.isFinite(configuredPastDays)
        ? Math.max(0, Math.min(1095, Math.round(configuredPastDays)))
        : 0;
    const futureDays = Number.isFinite(configuredFutureDays)
        ? Math.max(1, Math.min(1095, Math.round(configuredFutureDays)))
        : 31;

    return {
        minimum: addDays(today, -pastDays),
        maximum: addDays(today, futureDays)
    };
}

function clampCursorDate(date) {
    const candidate = date instanceof Date && Number.isFinite(date.getTime())
        ? startOfDay(date)
        : startOfDay(new Date());
    const bounds = configuredCursorDateBounds();
    if (candidate < bounds.minimum) return bounds.minimum;
    if (candidate > bounds.maximum) return bounds.maximum;
    return candidate;
}

function clampCurrentCursorDate() {
    const clampedDate = clampCursorDate(cursorDate);
    if (clampedDate.getTime() === cursorDate.getTime()) return false;
    cursorDate = clampedDate;
    return true;
}

function navigate(direction) {
    if (activeView === 'month') {
        cursorDate = new Date(
            cursorDate.getFullYear(),
            cursorDate.getMonth() + (direction * viewPeriod('month')),
            1
        );
    } else if (activeView === 'threeDays') {
        const firstVisibleDay = getVisibleDays(cursorDate, 1)[0];
        cursorDate = moveVisibleDays(firstVisibleDay, direction * viewPeriod('threeDays'));
    } else if (activeView === 'week' || activeView === 'workWeek') {
        cursorDate = addDays(startOfWeek(cursorDate), direction * viewPeriod(activeView) * 7);
    } else {
        cursorDate = addDays(cursorDate, direction * viewPeriod(activeView === 'list' ? 'list' : 'agenda'));
    }
    clampCurrentCursorDate();
    persistClientViewState();
    render();
}

function restoreClientViewState(defaultView) {
    activeView = calendarViews.has(defaultView) ? defaultView : 'agenda';
    cursorDate = startOfDay(new Date());

    const storedState = readClientViewState();
    if (!storedState || typeof storedState !== 'object') return;

    if (calendarViews.has(storedState.activeView)) {
        activeView = storedState.activeView;
    }
    if (Array.isArray(storedState.visibleCalendarIds)) {
        visibleCalendarIds = new Set(
            storedState.visibleCalendarIds
                .map(instanceId => Number(instanceId))
                .filter(instanceId => instanceId > 0)
        );
        normalizeVisibleCalendarIds();
    }
}

function persistClientViewState() {
    if (calendarViewStateStorageKey === '') return;

    const value = JSON.stringify({
        activeView,
        visibleCalendarIds: visibleCalendarIds instanceof Set
            ? Array.from(visibleCalendarIds).sort((left, right) => left - right)
            : null
    });
    try {
        window.localStorage.setItem(calendarViewStateStorageKey, value);
        return;
    } catch (error) {
        // Some embedded WebViews expose an opaque origin and reject Web Storage.
    }
    writeWindowNameViewState(value);
}

function readClientViewState() {
    if (calendarViewStateStorageKey === '') return null;

    let value = null;
    try {
        value = window.localStorage.getItem(calendarViewStateStorageKey);
    } catch (error) {
        // Fall back to window.name for embedded WebViews without Web Storage.
    }
    if (typeof value !== 'string' || value === '') {
        value = readWindowNameViewState();
    }
    if (typeof value !== 'string' || value === '') return null;

    try {
        return JSON.parse(value);
    } catch (error) {
        return null;
    }
}

function writeWindowNameViewState(value) {
    try {
        if (window.name && !window.name.startsWith('OpenCalendar:')) return;
        const state = window.name
            ? JSON.parse(window.name.slice('OpenCalendar:'.length))
            : {};
        state[calendarViewStateStorageKey] = value;
        window.name = `OpenCalendar:${JSON.stringify(state)}`;
    } catch (error) {
        // Client persistence is optional; rendering must continue without it.
    }
}

function readWindowNameViewState() {
    try {
        if (!window.name || !window.name.startsWith('OpenCalendar:')) return null;
        const state = JSON.parse(window.name.slice('OpenCalendar:'.length));
        return typeof state[calendarViewStateStorageKey] === 'string'
            ? state[calendarViewStateStorageKey]
            : null;
    } catch (error) {
        return null;
    }
}

function moveVisibleDays(start, amount) {
    let result = startOfDay(start);
    const direction = amount < 0 ? -1 : 1;
    let remaining = Math.abs(amount);
    while (remaining > 0) {
        result = addDays(result, direction);
        if (calendarState.settings.showWeekends !== false || !isWeekend(result)) {
            remaining--;
        }
    }
    return result;
}

async function sendAction(ident, value) {
    const actionValue = actionValueWithViewRange(value);
    if (typeof requestAction === 'function'
        || (isNativeVisualization() && await waitForNativeActionBridge())) {
        requestAction(ident, JSON.stringify(actionValue));
        return true;
    }
    if (!hasIPSViewActionBridge()) {
        showToast(t('Action failed.'), 'error');
        return false;
    }

    try {
        const payload = await calendarIPSViewRequest(ident, actionValue);
        handleMessage(payload);
        return true;
    } catch (error) {
        console.error('OpenCalendar IPSView request failed:', error);
        showToast(t(error instanceof Error ? error.message : 'Action failed.'), 'error');
        return false;
    }
}

function hasActionBridge() {
    return isNativeVisualization() || hasIPSViewActionBridge();
}

function isNativeVisualization() {
    return calendarVisualization.mode === 'symcon';
}

async function waitForNativeActionBridge(timeoutMilliseconds = 1500) {
    const deadline = Date.now() + timeoutMilliseconds;
    while (Date.now() < deadline) {
        if (typeof requestAction === 'function') {
            return true;
        }
        await new Promise(resolve => window.setTimeout(resolve, 50));
    }
    return false;
}

function hasIPSViewActionBridge() {
    return Boolean(calendarRuntimeEndpoint(calendarIPSViewConfig) && calendarIPSViewConfig?.token);
}

async function calendarIPSViewRequest(action, value) {
    const endpoint = calendarRuntimeEndpoint(calendarIPSViewConfig);
    if (!endpoint || !calendarIPSViewConfig?.token) {
        throw new Error(t('Action failed.'));
    }

    const body = new URLSearchParams();
    body.set('token', String(calendarIPSViewConfig.token));
    body.set('clientContractVersion', String(calendarClientContractVersion));
    body.set('action', action);
    body.set('value', JSON.stringify(value));

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: body.toString(),
        cache: 'no-store',
        credentials: 'same-origin'
    });
    const payload = await response.json();
    if (!response.ok || payload?.Error) {
        throw new Error(payload?.Error || `HTTP ${response.status}`);
    }

    return payload;
}

function requestIPSViewStateRefresh() {
    if (calendarVisualization.mode !== 'ipsview' || !hasIPSViewActionBridge()) return;
    if (eventEditingActive || document.visibilityState === 'hidden' || ipsViewStateRequestPending) {
        ipsViewStateRefreshRequested = true;
        return;
    }
    void refreshIPSViewState();
}

async function refreshIPSViewState() {
    if (!hasIPSViewActionBridge()) return;
    if (eventEditingActive || document.visibilityState === 'hidden') {
        ipsViewStateRefreshRequested = true;
        return;
    }
    if (ipsViewStateRequestPending) {
        ipsViewStateRefreshRequested = true;
        return;
    }

    ipsViewStateRequestPending = true;
    ipsViewStateRefreshRequested = false;
    const editingRevision = eventEditingRevision;
    try {
        const message = await calendarIPSViewRequest('LoadRange', actionValueWithViewRange({}));
        if (eventEditingActive || editingRevision !== eventEditingRevision) {
            ipsViewStateRefreshRequested = true;
            return;
        }
        handleMessage(message);
    } catch (error) {
        console.warn('OpenCalendar IPSView state refresh failed; using the last known state.', error);
    } finally {
        ipsViewStateRequestPending = false;
        if (ipsViewStateRefreshRequested && !eventEditingActive && document.visibilityState !== 'hidden') {
            ipsViewStateRefreshRequested = false;
            window.setTimeout(() => {
                void refreshIPSViewState();
            }, 0);
        }
    }
}

function startIPSViewStateRefresh() {
    if (!hasIPSViewActionBridge() || ipsViewStateRefreshTimer !== null) return;
    requestIPSViewStateRefresh();
    ipsViewStateRefreshTimer = window.setInterval(
        requestIPSViewStateRefresh,
        ipsViewStateRefreshIntervalMilliseconds
    );
}

function applyStaticTranslations() {
    document.querySelectorAll('label[for]').forEach(label => {
        label.textContent = t(label.textContent.trim());
    });
    document.querySelectorAll('[data-i18n]').forEach(element => {
        element.textContent = t(element.dataset.i18n || element.textContent.trim());
    });
    updateRecurrenceWeekdayLabels();
    [
        ['delete-button', 'Delete'],
        ['cancel-button', 'Cancel'],
        ['save-button', 'Save'],
        ['details-delete-button', 'Delete'],
        ['details-task-toggle-button', 'Mark completed'],
        ['details-load-attachments', 'Show attachments'],
        ['details-add-attachment', 'Add file'],
        ['details-close-button', 'Close'],
        ['details-edit-button', 'Edit'],
        ['edit-scope-cancel', 'Cancel'],
        ['edit-scope-confirm', 'Continue'],
        ['delete-confirm-cancel', 'Cancel'],
        ['delete-confirm-button', 'Delete'],
        ['attachment-delete-confirm-cancel', 'Cancel'],
        ['attachment-delete-confirm-button', 'Delete'],
        ['day-events-create-button', 'Create event on this day'],
        ['day-events-close-button', 'Close'],
        ['view-selector-close-button', 'Close'],
        ['calendar-filter-all', 'Select all'],
        ['calendar-filter-none', 'Select none'],
        ['calendar-filter-cancel', 'Cancel'],
        ['calendar-filter-apply', 'Apply']
    ].forEach(([id, text]) => { document.getElementById(id).textContent = t(text); });
    const providerButtonText = externalLinkActionLabel('Open in provider');
    const providerButton = document.getElementById('details-provider-button');
    providerButton.textContent = providerButtonText;
    providerButton.title = providerButtonText;
    providerButton.setAttribute('aria-label', providerButtonText);
    document.getElementById('details-external-link-input').setAttribute('aria-label', t('External link'));
    icsImportButtonLabel.textContent = icsImportText('Import ICS');
    icsImportButton.title = icsImportText('Import ICS');
    icsImportFile.setAttribute('aria-label', icsImportText('Import ICS'));
    document.getElementById('all-day-label').textContent = t('All day');
    document.getElementById('event-task-label').textContent = t('Task appointment');
    document.getElementById('event-task-completed-label').textContent = t('Completed');
    document.getElementById('dialog-title').textContent = t('Event');
    document.getElementById('details-dialog-title').textContent = t('Event details');
    document.getElementById('details-attachments-title').textContent = t('Attachments');
    eventAttachmentsLocalNote.textContent = t('Files added here are stored on the Symcon host, may be included in backups, and are available to everyone authorized for this view. They are not uploaded to the calendar provider.');
    eventAttachmentsProviderNote.textContent = t("Files added here are uploaded to the calendar provider. Access and retention follow the provider's sharing settings.");
    document.getElementById('attachment-delete-confirm-dialog-title').textContent = t('Delete attachment');
    document.getElementById('attachment-delete-confirm-question').textContent = t('Do you really want to delete this attachment?');
    document.getElementById('edit-scope-dialog-title').textContent = t('Edit recurring event');
    document.getElementById('edit-scope-question').textContent = t('Which events do you want to edit?');
    document.getElementById('delete-confirm-dialog-title').textContent = t('Delete event');
    document.getElementById('delete-confirm-question').textContent = t('Do you really want to delete this event?');
    document.getElementById('day-events-dialog-title').textContent = t('Day events');
    document.getElementById('view-selector-dialog-title').textContent = t('View');
    updateViewSelectorOptions();
    document.getElementById('calendar-filter-dialog-title').textContent = t('Filter calendars');
    document.getElementById('calendar-filter-note').textContent = t('This filter only changes the current view on this browser or monitor.');
    ['calendar', 'occasion', 'task-status', 'start', 'end', 'status', 'availability', 'reminder', 'location', 'description'].forEach(name => {
        const label = document.getElementById(`details-${name}-label`);
        label.textContent = t(label.textContent.trim());
    });
    document.getElementById('add-button-label').textContent = t('New event');
    [
        ['dialog-close', 'Close'],
        ['details-close', 'Close'],
        ['edit-scope-close', 'Close'],
        ['delete-confirm-close', 'Close'],
        ['attachment-delete-confirm-close', 'Close'],
        ['day-events-close', 'Close'],
        ['view-selector-close', 'Close'],
        ['calendar-filter-close', 'Close'],
        ['add-button', 'Create event']
    ].forEach(([id, text]) => {
        const button = document.getElementById(id);
        button.title = t(text);
        button.setAttribute('aria-label', t(text));
    });
}

// Older WebViews lack contrast-color(). Recompute after live palette changes, including disconnects.
function updateToolkitContrast() {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    for (const [key, role] of [['info', 'information'], ['ok', 'success'], ['error', 'danger'], ['violet', 'accent']]) {
        const hex = style.getPropertyValue('--visu-toolkit-' + key).trim();
        const property = '--cal-' + role + '-contrast';
        if (!/^#[0-9a-f]{6}$/i.test(hex)) {
            root.style.removeProperty(property);
            continue;
        }
        const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
            const v = parseInt(pair, 16) / 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        root.style.setProperty(property, luminance > 0.179 ? '#000000' : '#ffffff');
    }
}

document.addEventListener('DOMContentLoaded', updateToolkitContrast);
window.addEventListener('visu-toolkit-colors', updateToolkitContrast);

function showToast(message, level) {
    if (level === 'error' && eventDialog.open) {
        // A regular page toast is behind a modal dialog's top layer.
        let note = eventDialog.querySelector('.event-save-error');
        if (!note) {
            note = document.createElement('div');
            note.className = 'dialog-note event-save-error';
            note.setAttribute('role', 'alert');
            eventDialog.append(note);
        }
        note.textContent = message;
        note.scrollIntoView({block: 'nearest'});
        return;
    }
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast visible' + (level === 'error' ? ' error' : level === 'success' ? ' success' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = 'toast'; }, 3200);
}

function applySymconColorScheme() {
    const suppliedColor = getComputedStyle(document.body).getPropertyValue('--content-color').trim();
    if (!suppliedColor) return;

    const probe = document.createElement('span');
    probe.style.color = 'var(--content-color)';
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const components = getComputedStyle(probe).color.match(/[\d.]+/g);
    probe.remove();
    if (!components || components.length < 3) return;

    const luminance = (299 * Number(components[0]) + 587 * Number(components[1]) + 114 * Number(components[2])) / 1000;
    document.documentElement.style.colorScheme = luminance < 128 ? 'light' : 'dark';
}

function t(value) {
    try {
        if (calendarTranslations[value]) return calendarTranslations[value];
        return typeof translate === 'function' ? translate(value) : value;
    }
    catch (error) { return value; }
}
function element(tag, className) { const node = document.createElement(tag); node.className = className; return node; }
function startOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function startOfWeek(date) { const result = startOfDay(date); const day = result.getDay() || 7; result.setDate(result.getDate() - day + 1); return result; }
function isoWeek(date) {
    const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const weekday = target.getUTCDay() || 7;
    target.setUTCDate(target.getUTCDate() + 4 - weekday);
    const year = target.getUTCFullYear();
    const yearStart = new Date(Date.UTC(year, 0, 1));
    return {
        year,
        week: Math.ceil((((target - yearStart) / 86400000) + 1) / 7)
    };
}
function isoWeekNumber(date) { return isoWeek(date).week; }
function isoWeekKey(date) {
    const value = isoWeek(date);
    return `${value.year}-${value.week}`;
}
function formatCalendarWeekLabel(days) {
    const calendarWeeks = [];
    const seen = new Set();
    days.forEach(day => {
        const key = isoWeekKey(day);
        if (seen.has(key)) return;
        seen.add(key);
        calendarWeeks.push(isoWeekNumber(day));
    });
    return `${t('CW')} ${calendarWeeks.join('/')}`;
}
function dayOfYear(date) {
    return Math.floor((
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
        - Date.UTC(date.getFullYear(), 0, 0)
    ) / 86400000);
}
function daysInYear(date) {
    const year = date.getFullYear();
    return new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
}
function formatDayHeading(date, options, showDayOfYear, eventCount, showEventCount) {
    const formattedDate = new Intl.DateTimeFormat(undefined, options).format(date);
    const parts = [formattedDate];
    if (showDayOfYear) {
        parts.push(`${t('Day')} ${dayOfYear(date)}/${daysInYear(date)}`);
    }
    if (showEventCount) {
        parts.push(`${eventCount} ${t(eventCount === 1 ? 'Event' : 'Events')}`);
    }
    return parts.join(' · ');
}
function addDays(date, days) { const result = new Date(date); result.setDate(result.getDate() + days); return result; }
function isWeekend(date) { return date.getDay() === 0 || date.getDay() === 6; }
function isToday(date) { return dayKey(date) === dayKey(new Date()); }
function dayKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function localDate(date) { return dayKey(date); }
function localDateTime(date) { return `${localDate(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`; }
function readInputDate(value) {
    const dateOnly = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
}
function inputDateValue(value, allDay, exclusiveEnd = false) {
    if (!value) return '';
    if (!allDay) return new Date(value).toISOString();
    const date = readInputDate(value.slice(0, 10));
    if (!date) return '';
    return localDate(exclusiveEnd ? addDays(date, 1) : date);
}
function eventStart(event) {
    return event.allDay ? allDayDate(event.start, event.startTimestamp) : new Date(Number(event.startTimestamp || 0) * 1000);
}
function eventEnd(event) {
    return event.allDay
        ? allDayDate(event.end, event.endTimestamp || event.startTimestamp)
        : new Date(Number(event.endTimestamp || event.startTimestamp || 0) * 1000);
}
function allDayDate(value, fallbackTimestamp) {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
        return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    return new Date(Number(fallbackTimestamp || 0) * 1000);
}
function eventOverlaps(event, start, end) { const eventStartDate = eventStart(event); let eventEndDate = eventEnd(event); if (eventEndDate <= eventStartDate) eventEndDate = new Date(eventStartDate.getTime() + 1); return eventStartDate < end && eventEndDate > start; }
function formatTime(date) { return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(date); }
function viewPeriod(view) {
    const periods = {
        agenda: ['agendaPeriodDays', 14, 1, 366],
        list: ['listPeriodDays', 14, 1, 366],
        threeDays: ['threeDaysPeriodDays', 3, 1, 31],
        week: ['weekPeriodWeeks', 1, 1, 12],
        workWeek: ['weekPeriodWeeks', 1, 1, 12],
        month: ['monthPeriodMonths', 1, 1, 12]
    };
    const [setting, fallback, minimum, maximum] = periods[view] || periods.agenda;
    const value = Number(calendarState.settings[setting]);
    return Number.isFinite(value) ? Math.max(minimum, Math.min(maximum, Math.round(value))) : fallback;
}
function formatViewPeriod(view) {
    const count = viewPeriod(view);
    const units = {
        agenda: ['Day', 'Days'],
        list: ['Day', 'Days'],
        threeDays: ['Day', 'Days'],
        week: ['Week', 'Weeks'],
        workWeek: ['Week', 'Weeks'],
        month: ['Month', 'Months']
    };
    const [singular, plural] = units[view] || units.agenda;
    return `${count} ${t(count === 1 ? singular : plural)}`;
}
function formatMonth(date) {
    return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date);
}
function formatRange(start, end) { return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short' }).format(start) + ' – ' + new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric' }).format(end); }
function formatCompactRange(start, end) {
    if (!document.documentElement.lang.toLowerCase().startsWith('de')) {
        return new Intl.DateTimeFormat(undefined, {day: 'numeric', month: 'numeric', year: '2-digit'}).formatRange(start, end);
    }

    const compactDate = date => `${date.getDate()}.${date.getMonth() + 1}.${String(date.getFullYear()).slice(-2)}`;
    if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
        return start.getDate() === end.getDate()
            ? compactDate(end)
            : `${start.getDate()}.–${compactDate(end)}`;
    }
    if (start.getFullYear() === end.getFullYear()) {
        return `${start.getDate()}.${start.getMonth() + 1}.–${compactDate(end)}`;
    }
    return `${compactDate(start)}–${compactDate(end)}`;
}
function formatCompactMonth(date) {
    if (document.documentElement.lang.toLowerCase().startsWith('de')) {
        return `${date.getMonth() + 1}.${String(date.getFullYear()).slice(-2)}`;
    }
    return new Intl.DateTimeFormat(undefined, {month: 'numeric', year: '2-digit'}).format(date);
}
function safeColor(value) {
    if (/^#[0-9a-f]{6}$/i.test(value || '')) return value;
    return getComputedStyle(document.documentElement).getPropertyValue('--cal-accent').trim() || 'currentColor';
}

initializeIPSViewEventStatePickers();
initializeIPSViewDatePickers();
eventDialog.addEventListener('keydown', handleIPSViewPickerTab);

if (calendarVisualization.state && typeof calendarVisualization.state === 'object') {
    handleMessage({ type: 'state', payload: calendarVisualization.state });
}

if (calendarVisualization.mode === 'ipsview') {
    startIPSViewStateRefresh();
}
