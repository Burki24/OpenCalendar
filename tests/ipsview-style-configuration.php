<?php

declare(strict_types=1);

use Burki24\SymconModuleHelper\IPSViewControlThemeHelper;
use Burki24\SymconModuleHelper\IPSViewStyleConfigurationHelper;

require_once __DIR__ . '/../libs/helper/IPSViewControlThemeHelper.php';
require_once __DIR__ . '/../libs/helper/IPSViewStyleConfigurationHelper.php';

final class IPSViewStyleConfigurationConsumer
{
    use IPSViewStyleConfigurationHelper {
        IPSViewStyleFormItems as public formItems;
        IPSViewResolvedStyle as public resolvedStyle;
    }

    public function __construct(private int $source = self::IPSVIEW_STYLE_SOURCE_LIGHT)
    {
    }

    protected function ReadPropertyInteger(string $name): int
    {
        return $name === 'IPSViewStyleSource' ? $this->source : 0;
    }

    protected function ReadPropertyBoolean(string $name): bool
    {
        return false;
    }

    protected function ReadPropertyFloat(string $name): float
    {
        return 0.0;
    }

    protected function ReadPropertyString(string $name): string
    {
        return '';
    }
}

/** @return list<string> */
function nativeStyleFormFamilies(IPSViewStyleConfigurationConsumer $consumer): array
{
    foreach ($consumer->formItems() as $item) {
        if (($item['name'] ?? '') === 'IPSViewStyleNativeColorsPanel') {
            $sections = array_column($item['items'], 'items', 'name');
            if (isset($sections['IPSViewStyleNativeActiveFields'])) {
                $active = array_column($sections['IPSViewStyleNativeActiveFields'], 'name');
                $custom = array_column($sections['IPSViewStyleNativeCustomFields'], 'name');
                assertIPSViewStyleConfiguration(
                    $active === str_replace('NativeFamily_', 'NativePreviewFamily_', $custom),
                    'The active and editable native color groups must match.'
                );
                return $custom;
            }
            return array_values(array_column($item['items'], 'name'));
        }
    }

    throw new RuntimeException('The native IPSView color panel is missing.');
}

function assertIPSViewStyleConfiguration(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$root = dirname(__DIR__);
$moduleSource = (string) file_get_contents($root . '/Kalender Ansicht/module.php');
$configurationHelperSource = (string) file_get_contents($root . '/libs/helper/IPSViewStyleConfigurationHelper.php');
$controlThemeSource = (string) file_get_contents($root . '/libs/helper/IPSViewControlThemeHelper.php');
$helperManifest = json_decode(
    (string) file_get_contents($root . '/libs/helper/manifest.json'),
    true,
    512,
    JSON_THROW_ON_ERROR
);

$fields = IPSViewControlThemeHelper::fields();
assertIPSViewStyleConfiguration(
    count($fields) === 109 && count(array_unique($fields)) === 109,
    'The shared IPSView native color catalogue must contain exactly 109 unique fields.'
);
assertIPSViewStyleConfiguration(
    count(IPSViewControlThemeHelper::families()) === 15,
    'The 109 native IPSView colors must remain grouped into 15 families.'
);
assertIPSViewStyleConfiguration(
    IPSViewControlThemeHelper::styleFieldForDocument([], 'ColorView') === 'ViewBackground'
        && IPSViewControlThemeHelper::styleFieldForDocument([], 'ColorPage') === 'PageBackground',
    'ColorView and ColorPage must keep separate View/Page semantics.'
);
assertIPSViewStyleConfiguration(
    !((bool) (IPSViewControlThemeHelper::definition('ColorView')['legacy'] ?? true)),
    'ColorView must remain a current native IPSView color field.'
);

$mediaConsumer = new IPSViewStyleConfigurationConsumer(IPSViewStyleConfigurationConsumer::IPSVIEW_STYLE_SOURCE_MEDIA);
$resolved = $mediaConsumer->resolvedStyle('{"ColorPage":{"R":0,"G":255,"B":255,"A":255,"Type":0,"Pattern":"12"}}');
assertIPSViewStyleConfiguration(
    $resolved['ViewBackground'] === '#404040' && $resolved['PageBackground'] === '#00FFFF',
    'Missing ColorView must resolve to the IPSView default #404040 and must never fall back to ColorPage.'
);
$defaultConsumer = new IPSViewStyleConfigurationConsumer();
assertIPSViewStyleConfiguration(
    nativeStyleFormFamilies($defaultConsumer) === array_map(
        static fn (string $family): string => 'IPSViewStyleNativeFamily_' . $family,
        array_keys(IPSViewControlThemeHelper::families())
    ),
    'The shared configuration helper must expose all 15 native IPSView color families by default.'
);
assertIPSViewStyleConfiguration(
    str_contains($moduleSource, 'use Burki24\\SymconModuleHelper\\IPSViewStyleConfigurationHelper;')
        && str_contains($moduleSource, "require_once __DIR__ . '/../libs/helper/IPSViewStyleConfigurationHelper.php';")
        && str_contains($moduleSource, 'use IPSViewStyleConfigurationHelper {')
        && !str_contains($moduleSource, 'use Burki24\\SymconModuleHelper\\IPSViewStyleHelper;'),
    'Calendar View must use IPSViewStyleConfigurationHelper as its shared IPSView style layer.'
);

$configManifest = $helperManifest['helpers']['IPSViewStyleConfigurationHelper'] ?? null;
$configVersionMatch = [];
assertIPSViewStyleConfiguration(
    is_array($configManifest)
        && preg_match('/@version\s+(\d+\.\d+\.\d+)/', $configurationHelperSource, $configVersionMatch) === 1
        && ($configManifest['version'] ?? null) === $configVersionMatch[1]
        && ($configManifest['sha256'] ?? null) === hash('sha256', $configurationHelperSource),
    'The vendored IPSViewStyleConfigurationHelper must match its helper manifest entry.'
);

$controlThemeManifest = $helperManifest['helpers']['IPSViewControlThemeHelper'] ?? null;
if (!is_array($controlThemeManifest) && is_array($configManifest)) {
    foreach ($configManifest['dependencies'] ?? [] as $dependency) {
        if (is_array($dependency) && ($dependency['name'] ?? null) === 'IPSViewControlThemeHelper') {
            $controlThemeManifest = $dependency;
            break;
        }
    }
}
$controlThemeVersionMatch = [];
assertIPSViewStyleConfiguration(
    is_array($controlThemeManifest)
        && preg_match('/@version\s+(\d+\.\d+\.\d+)/', $controlThemeSource, $controlThemeVersionMatch) === 1
        && ($controlThemeManifest['version'] ?? null) === $controlThemeVersionMatch[1]
        && ($controlThemeManifest['sha256'] ?? null) === hash('sha256', $controlThemeSource),
    'The vendored IPSViewControlThemeHelper must match its helper manifest entry.'
);

fwrite(STDOUT, "Shared IPSView style configuration integration verified.\n");
