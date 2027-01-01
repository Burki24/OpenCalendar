<?php

declare(strict_types=1);

require_once (getenv('SYMCON_MODULE_CI_ROOT') ?: dirname(__DIR__, 2) . '/Symcon_ModuleCI') . '/php-tests/scripts/VisuToolkitCheck.php';
VisuToolkitCheck::colors(dirname(__DIR__));

require_once __DIR__ . '/stubs/autoload.php';

IPS\Kernel::reset();
IPS\ModuleLoader::loadSingleModule(dirname(__DIR__) . '/Kalender Ansicht', '{122338A9-8B35-0E58-DDDA-B9C094C88CE8}');

// The stub has no HTTP hook implementation. Resolve the real module files for this subclass.
final class ToolkitCalendarView extends CalendarView
{
    // The link manager stub cannot enumerate links for the Symcon 9.1 tile chrome.
    public function ApplyChanges(): void
    {
        IPSModuleStrict::ApplyChanges();
        $this->ApplyVisuToolkit();
    }

    public function preparePage(): void
    {
        $this->MaintainIPSViewHTMLVariable('IPSViewCalendar', 'Calendar', 10);
        $this->WriteAttributeBoolean('RuntimeReady', true);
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

    protected function LoadConfigurationForm(): array
    {
        return json_decode(file_get_contents(dirname(__DIR__) . '/Kalender Ansicht/form.json'), true, 512, JSON_THROW_ON_ERROR);
    }
}

final class CalendarVisuCore extends IPSModuleStrict
{
    public function Create(): void
    {
        parent::Create();
        $this->RegisterPropertyInteger('Visualization', 0);
    }

    public function ApplyChanges(): void
    {
        parent::ApplyChanges();
        $this->SetStatus(102);
    }
}

function WWXVT_GetColors(int $instanceID): string
{
    return json_encode($GLOBALS['colors'][$instanceID], JSON_THROW_ON_ERROR);
}

$viewModule = '{1B19AB6B-9052-EA85-F158-86A13FE6F5BA}';
$coreModule = '{C0B877FD-7401-CC8A-068A-14DD88B619F5}';
$metadata = new ReflectionProperty(IPS\ModuleLoader::class, 'modules');
$modules = $metadata->getValue();
$modules[$coreModule] = array_replace($modules[$viewModule], [
    'Class' => CalendarVisuCore::class, 'ModuleID' => $coreModule, 'ModuleName' => 'Visu Core'
]);
$modules[$viewModule]['Class'] = ToolkitCalendarView::class;
$tileModule = '{B5B875BB-9B76-45FD-4E67-2607E45B3AC4}';
$modules[$tileModule] = array_replace($modules[$coreModule], ['ModuleID' => $tileModule, 'ModuleName' => 'Tile Visualization']);
$metadata->setValue(null, $modules);
$visualization = IPS_CreateInstance($tileModule);
IPS_ApplyChanges($visualization);
$core = IPS_CreateInstance($coreModule);
IPS_SetProperty($core, 'Visualization', $visualization);
IPS_ApplyChanges($core);
$colors[$core] = [
    'version' => 1,
    'roles'   => [
        'info'  => '#2468AC', 'ok' => '#228877', 'warning' => '#AB731C', 'error' => '#C53756',
        'event' => '#101112', 'task' => '#202122', 'neutral' => '#909192', 'all' => '#554433'
    ],
    'palette' => ['violet' => '#894CC1']
];
$id = IPS_CreateInstance($viewModule);
$view = IPS\InstanceManager::getInstanceInterface($id);

function checkCalendarColors(bool $ok, string $message): void
{
    if (!$ok) {
        throw new RuntimeException($message);
    }
}

function calendarColorControls(array $items): array
{
    $controls = [];
    foreach ($items as $item) {
        if (isset($item['name'])) {
            $controls[$item['name']] = $item;
        }
        $controls += calendarColorControls($item['items'] ?? []);
    }
    return $controls;
}

$form = static fn (): array => calendarColorControls(json_decode($view->GetConfigurationForm(), true, 512, JSON_THROW_ON_ERROR)['elements']);
$tile = static fn (): string => $view->GetVisualizationTile();
$page = static fn (): string => $view->GetIPSViewHTML();
$automatic = '/--visu-toolkit-[a-z]+:#[0-9A-F]{6};/';
checkCalendarColors(!preg_match($automatic, $tile() . $page()), 'An installed toolkit must not opt users in.');

IPS_SetProperty($id, 'VisuToolkitInstance', $core);
IPS_SetProperty($id, 'IPSViewVisuToolkitInstance', $core);
IPS_SetProperty($id, 'IPSViewStyleInformationColor', 0x112233);
IPS_SetProperty($id, 'IPSViewStyleAccentColor', 0x334455);
IPS_ApplyChanges($id);
checkCalendarColors(str_contains($tile(), '--symc-info:#2468AC;') && !preg_match($automatic, $tile()), 'Legacy tile status colors changed.');
checkCalendarColors(str_contains($page(), '--ipsview-information: #112233;') && !preg_match($automatic, $page()), 'Legacy IPSView overrides changed.');

IPS_SetProperty($id, 'VisualizationThemeUseCustomColors', true);
IPS_SetProperty($id, 'VisualizationThemeAccentColor', 0x112244);
IPS_SetProperty($id, 'VisuToolkitColorSource', $core);
IPS_ApplyChanges($id);
checkCalendarColors(!preg_match($automatic, $page()), 'Tile selection leaked into IPSView.');
IPS_SetProperty($id, 'IPSViewVisuToolkitColorSource', $core);
IPS_SetProperty($id, 'EnableIPSView', true);
IPS_ApplyChanges($id);
VisuToolkitCheck::form(json_decode($view->GetConfigurationForm(), true, 512, JSON_THROW_ON_ERROR)['elements'], $core);
$controls = $form();
checkCalendarColors(!$controls['VisualizationThemeAccentColor']['enabled'], 'The inherited tile accent is editable.');
foreach (['VisuToolkitDesignSelection', 'IPSViewVisuToolkitDesignSelection'] as $name) {
    checkCalendarColors(in_array([$core, true], array_map(static fn (array $option): array => array_column($option['value'], 'value'), $controls[$name]['options']), true), 'Missing source selector ' . $name);
}
checkCalendarColors(!$controls['IPSViewStyleAccentColor']['enabled'], 'An inherited field is editable.');
checkCalendarColors(str_contains($page(), '--ipsview-accent: #894CC1;'), 'Native IPSView accent was not inherited.');
foreach ([$tile(), $page()] as $html) {
    foreach ($colors[$core]['roles'] + $colors[$core]['palette'] as $key => $color) {
        checkCalendarColors(str_contains($html, '--visu-toolkit-' . $key . ':' . $color . ';'), 'Missing toolkit color ' . $key);
        checkCalendarColors(str_contains($html, 'var(--visu-toolkit-' . $key), 'Unused toolkit color ' . $key);
    }
}

$colors[$core]['design'] = ['accentColor' => '#00CDAB', 'onAccentColor' => '#FFFFFF', 'defaultCardColor' => '#FFFFFF', 'onDefaultCardColor' => '#000000'];
IPS_SetProperty($id, 'VisuToolkitUseDesign', true);
IPS_SetProperty($id, 'IPSViewVisuToolkitUseDesign', true);
IPS_ApplyChanges($id);
checkCalendarColors(str_contains($tile(), '--visu-toolkit-design-accent:#00CDAB;'), 'Design accent missing from the tile.');
checkCalendarColors(str_contains($page(), '--visu-toolkit-selection-text:#FFFFFF;'), 'Preserve supplied text by default.');
IPS_SetProperty($id, 'IPSViewAutoSelectionContrast', true);
IPS_ApplyChanges($id);
checkCalendarColors(str_contains($page(), '--visu-toolkit-selection-text:#000000;'), 'Correct low contrast in IPSView.');
checkCalendarColors(str_contains($tile(), '--visu-toolkit-on-accent:#FFFFFF;'), 'Keep the tile independent.');
IPS_SetProperty($id, 'VisuToolkitUseDesign', false);
IPS_SetProperty($id, 'IPSViewVisuToolkitUseDesign', false);
IPS_ApplyChanges($id);
checkCalendarColors(!str_contains($tile() . $page(), '--visu-toolkit-design-accent:'), 'Release selection colors in palette mode.');
$view->preparePage();
$variable = IPS_GetObjectIDByIdent('IPSViewCalendar', $id);
$colors[$core]['roles']['task'] = '#ABCDEF';
$colors[$core]['palette']['violet'] = 'invalid';
$view->MessageSink(time(), $core, IM_CHANGESETTINGS, []);
checkCalendarColors(str_contains(GetValue($variable), '--visu-toolkit-task:#ABCDEF;'), 'Stored IPSView page stayed stale.');
checkCalendarColors(str_contains($tile(), '--visu-toolkit-task:#ABCDEF;'), 'Tile did not refresh.');
checkCalendarColors(!str_contains($tile(), '--visu-toolkit-violet:') && str_contains($page(), '--ipsview-accent: #334455;'), 'Invalid accent did not fall back.');
checkCalendarColors($form()['IPSViewStyleAccentColor']['enabled'] ?? true, 'Missing accent must unlock the local field.');
checkCalendarColors($form()['VisualizationThemeAccentColor']['enabled'] ?? true, 'Missing tile accent must unlock the local field.');
checkCalendarColors(str_contains($tile(), '#112244'), 'The saved tile accent was lost.');

IPS_SetProperty($id, 'IPSViewStyleSource', 2);
IPS_ApplyChanges($id);
checkCalendarColors(!preg_match($automatic, $page()) && preg_match($automatic, $tile()), 'IPSView presets must stay independent.');
IPS_SetProperty($id, 'IPSViewStyleSource', 0);
IPS_SetProperty($id, 'VisuToolkitColorSource', 0);
IPS_ApplyChanges($id);
checkCalendarColors(!preg_match($automatic, $tile()) && preg_match($automatic, $page()), 'Switching off the tile affected IPSView.');
$view->MessageSink(time(), $core, OM_UNREGISTER, []);
checkCalendarColors(!preg_match($automatic, $page()), 'Removed source is still active.');
IPS_SetProperty($id, 'IPSViewVisuToolkitColorSource', 0);
IPS_ApplyChanges($id);
checkCalendarColors(str_contains($page(), '--ipsview-information: #112233;') && !str_contains($tile(), '--symc-info:#2468AC;'), 'Off must restore local colors even with legacy links.');
echo "Calendar Visu Toolkit checks passed.\n";
