<?php

declare(strict_types=1);

require_once __DIR__ . '/stubs/autoload.php';

IPS\Kernel::reset();
foreach (['Kalender', 'Kalender Ansicht'] as $folder) {
    IPS\ModuleLoader::loadSingleModule(dirname(__DIR__) . '/' . $folder, '{122338A9-8B35-0E58-DDDA-B9C094C88CE8}');
}

final class StartupCalendar extends Calendar
{
    public ?string $invalidStatus = null;

    public function GetCalendarStatus(): string
    {
        return $this->invalidStatus ?? parent::GetCalendarStatus();
    }

    public function cacheEvents(string $prefix, int $count): void
    {
        $events = [];
        $start = time();
        for ($i = 1; $i <= $count; ++$i) {
            $events[] = [
                'uid'            => $prefix . $i,
                'summary'        => $prefix . $i,
                'start'          => date('c', $start),
                'end'            => date('c', $start + 3600),
                'startTimestamp' => $start,
                'endTimestamp'   => $start + 3600,
                'allDay'         => false
            ];
        }
        $this->WritePersistentJsonCache('CachedEvents', $events);
    }

    protected function getTime(): int
    {
        return 0;
    }

    // The strict stub passes undefined arguments to GetBufferList().
    protected function GetBufferList(): array
    {
        return (new ReflectionProperty(IPSModuleStrict::class, 'module'))->getValue($this)->GetBufferList();
    }
}

final class StartupView extends CalendarView
{
    public array $updates = [];

    public function interval(string $timer = 'InitializationRefreshTimer'): int
    {
        return $this->GetTimerInterval($timer);
    }

    // The stubs lack Symcon 9.1 tile visibility and link enumeration. Start via the kernel message.
    public function ApplyChanges(): void
    {
        IPSModuleStrict::ApplyChanges();
        $this->MaintainIPSViewHTMLVariable('IPSViewCalendar', 'Calendar', 10);
        $this->MessageSink(time(), 0, IPS_KERNELSTARTED, []);
    }

    protected function getTime(): int
    {
        return 0;
    }

    protected function RegisterHook(string $HookPath): bool
    {
        return true;
    }

    protected function VisualizationAssetDirectory(): string
    {
        return dirname(__DIR__) . '/Kalender Ansicht/visualization';
    }

    protected function UpdateVisualizationValue(mixed $Value): bool
    {
        $this->updates[] = json_decode($Value, true, 512, JSON_THROW_ON_ERROR);
        return true;
    }
}

function expectStartup(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

function expectReadiness(int $id, bool $ready): void
{
    $status = json_decode(IPSKAL_GetCalendarStatus($id), true, 512, JSON_THROW_ON_ERROR);
    expectStartup(($status['runtimeReady'] ?? null) === $ready, 'IPSKAL_GetCalendarStatus must report boolean runtimeReady.');
    expectStartup(
        isset($status['calendarId'], $status['eventCount'], $status['lastSynchronization'], $status['lastError']),
        'Existing status fields must remain available.'
    );
}

function startupInstance(string $moduleId, string $class): int
{
    $module = IPS\ModuleLoader::getModule($moduleId);
    $module['Class'] = $class;
    $id = IPS\ObjectManager::registerObject(1);
    IPS\InstanceManager::createInstance($id, $module);
    return $id;
}

function startupCalendarId(string $name, bool $active = true): int
{
    $id = startupInstance('{227B63E4-4223-316B-76E9-FD3849689562}', StartupCalendar::class);
    IPS_SetProperty($id, 'Active', $active);
    IPS_SetProperty($id, 'CalendarID', $name);
    IPS_ApplyChanges($id);
    expectReadiness($id, false);
    return $id;
}

$first = startupCalendarId('first');
$second = startupCalendarId('second');
$rows = [
    ['InstanceID' => $first, 'Enabled' => true],
    ['InstanceID' => $second, 'Enabled' => true],
    ['InstanceID' => startupCalendarId('inactive', false), 'Enabled' => true],
    ['InstanceID' => startupCalendarId('excluded'), 'Enabled' => false]
];
$calendar = IPS\InstanceManager::getInstanceInterface($second);
expectStartup(IPSKAL_Initialize($first), 'First calendar must start.');
expectReadiness($first, true);

$id = startupInstance('{1B19AB6B-9052-EA85-F158-86A13FE6F5BA}', StartupView::class);
$view = IPS\InstanceManager::getInstanceInterface($id);
$rows[] = ['InstanceID' => 999999, 'Enabled' => true];
$rows[] = ['InstanceID' => $id, 'Enabled' => true]; // A stale ID may now refer to another module.
IPS_SetProperty($id, 'Calendars', json_encode($rows, JSON_THROW_ON_ERROR));
IPS_SetProperty($id, 'EnableIPSView', true);
IPS_ApplyChanges($id);
expectStartup($view->interval('InitializationTimer') === 5000 && $view->Initialize(), 'View must initialize after its normal delay.');
expectStartup(!$view->RefreshInitialization() && $view->interval() === 1000, 'One pending calendar must schedule a retry.');
expectStartup(IPSKAL_Initialize($second), 'Second calendar must start.');
expectReadiness($second, true);
$calendar->cacheEvents('DelayedEvent', 1);
$view->updates = [];
expectStartup($view->RefreshInitialization() && $view->interval() === 0, 'The first ready check must finish the cycle.');
$payload = $view->updates[0]['payload'] ?? [];
expectStartup(count($view->updates) === 1 && ($payload['events'][0]['summary'] ?? '') === 'DelayedEvent1', 'The tile must receive the new event.');
$htmlId = IPS_GetObjectIDByIdent('IPSViewCalendar', $id);
expectStartup(str_contains(GetValueString($htmlId), 'DelayedEvent'), 'IPSView must receive the new event.');

// Apply a new selection with 15 ready calendars and 65 events.
$selection = array_slice($rows, 0, 2);
for ($i = 3; $i <= 15; ++$i) {
    $source = startupCalendarId('source-' . $i);
    expectStartup(IPSKAL_Initialize($source), 'Additional calendar must start.');
    IPS\InstanceManager::getInstanceInterface($source)->cacheEvents('ReadyEvent-' . $i . '-', 5);
    $selection[] = ['InstanceID' => $source, 'Enabled' => true];
}
$calendar->cacheEvents('DelayedEvent', 0);
IPS_SetProperty($id, 'Calendars', json_encode($selection, JSON_THROW_ON_ERROR));
IPS_ApplyChanges($id);
expectStartup($view->Initialize() && $view->interval() === 1000, 'The view must schedule the first check.');
$view->updates = [];
expectStartup($view->RefreshInitialization() && $view->interval() === 0, 'Ready calendars must not cause retries.');
$payload = $view->updates[0]['payload'];
expectStartup(count($payload['calendars']) === 15 && count($payload['events']) === 65, 'The tile must receive the full selection.');
$html = GetValueString($htmlId);
foreach ($payload['events'] as $event) {
    expectStartup(str_contains($html, $event['summary']), 'IPSView must include each current event.');
}
expectStartup(!str_contains($html, 'DelayedEvent'), 'IPSView must discard stale events.');

$view->Initialize();

foreach (['{}', '{', 'null', '{"runtimeReady":"false"}'] as $invalid) {
    $calendar->invalidStatus = $invalid;
    expectStartup(!$view->RefreshInitialization() && $view->interval() === 1000, 'Invalid status must not signal readiness.');
}
$calendar->invalidStatus = null;
expectStartup($view->RefreshInitialization() && $view->interval() === 0, 'Valid status must end retries.');

// Reapplying module configuration resets readiness until the next initialization.
$calendar->cacheEvents('PreservedEvent', 1);
IPS_ApplyChanges($second);
expectReadiness($second, false);
$view->MessageSink(time(), 0, IPS_KERNELSTARTED, []);
expectStartup($view->interval('InitializationTimer') === 5000 && $view->Initialize(), 'Kernel start must schedule a new cycle.');
$view->updates = [];
for ($attempt = 1; $attempt < 30; ++$attempt) {
    expectStartup(!$view->RefreshInitialization() && $view->interval() === 1000, 'A pending calendar must retry below the limit.');
}
expectStartup($view->RefreshInitialization() && $view->interval() === 0, 'The thirtieth check must stop even if still pending.');
expectStartup(count($view->updates) === 1, 'The limit must trigger one final update.');
$calendar->MessageSink(time(), 0, IPS_KERNELSTARTED, []);
expectStartup(IPSKAL_Initialize($second) && $view->Initialize() && $view->RefreshInitialization(), 'Restart must recover both modules.');
expectReadiness($second, true);
expectStartup(str_contains(GetValueString($htmlId), 'PreservedEvent1'), 'Restart must preserve cached events.');
fwrite(STDOUT, "Calendar readiness contract tests passed.\n");
