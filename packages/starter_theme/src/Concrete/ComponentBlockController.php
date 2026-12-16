<?php

namespace Concrete\Package\StarterTheme;

use Concrete\Core\Block\BlockController;
use Concrete\Core\Error\ErrorList\ErrorList;
use Concrete\Core\File\File;
use Concrete\Core\Form\Service\DestinationPicker\DestinationPicker;
use Concrete\Core\Page\Page;
use Concrete\Core\Support\Facade\Url;

defined('C5_EXECUTE') or die('Access Denied.');

/**
 * SPIKE (docs/adr/0025): a block type that renders one component.
 * A block type only sets $btTable and $component. The form is built from the
 * component's documentation (components/<name>.doc.json, written by the
 * front-end tooling from the template's @param), and the data is stored as JSON
 * in one column ("data"), so a change to @param needs no change to the table.
 *
 * Inputs by @param type:
 * - string: text input. boolean: checkbox.
 * - Array<{a: string, …}>: rows of text inputs.
 * - Image: Concrete's image selector; stores the file ID, the template gets {src, alt}.
 * - Link: Concrete's destination picker and a label; stores {type, value, label},
 *   the template gets {href, label}.
 * Other types are left out of the form.
 * A block saved before a param's type changed keeps the old value; values that
 * do not match the param's current type are left out when read (see matches()).
 */
abstract class ComponentBlockController extends BlockController
{
    /** Destinations a Link can point to. */
    public const LINK_PICKERS = ['none', 'page', 'file', 'external_url' => ['maxlength' => 255]];

    /** Empty rows shown after the filled ones in a rows input. */
    public const EXTRA_ROWS = 3;

    /** The component's name (src/components/<name>/). */
    protected $component;

    protected $btInterfaceWidth = 640;

    protected $btInterfaceHeight = 560;

    /** @var string|null JSON, the column of the block's table */
    public $data;

    public function getBlockTypeName()
    {
        return t('Component: %s', $this->component);
    }

    public function getBlockTypeDescription()
    {
        return strtok($this->doc()['description'] ?? '', "\n") ?: '';
    }

    public function add()
    {
        $this->edit();
    }

    public function edit()
    {
        $this->set('params', $this->params());
        $this->set('values', $this->values());
    }

    public function view()
    {
        $this->set('html', Components::render($this->component, $this->templateData()));
    }

    /**
     * How the form edits a param: string, boolean, rows, Image, Link, or null (not supported).
     *
     * @return array{kind: string, fields?: string[]}|null
     */
    public static function input(array $param): ?array
    {
        $type = $param['type'];
        if (in_array($type, ['string', 'boolean', 'Image', 'Link'], true)) {
            return ['kind' => $type];
        }
        // Array<{label: string, note: string}>
        if (preg_match('/^Array<\{(.+)\}>$/', $type, $m)) {
            $fields = [];
            foreach (explode(',', $m[1]) as $field) {
                if (!preg_match('/^\s*(\w+)\s*:\s*string\s*$/', $field, $f)) {
                    return null;
                }
                $fields[] = $f[1];
            }

            return ['kind' => 'rows', 'fields' => $fields];
        }

        return null;
    }

    /**
     * Whether a stored value matches the param's current type (what save() stores
     * for its input). Params the form does not support are not checked.
     */
    public static function matches(array $param, mixed $value): bool
    {
        $input = self::input($param);
        if ($input === null) {
            return true;
        }
        if ($input['kind'] === 'rows') {
            if (!is_array($value) || !array_is_list($value)) {
                return false;
            }
            foreach ($value as $row) {
                if (!is_array($row)) {
                    return false;
                }
                foreach ($input['fields'] as $field) {
                    if (!is_string($row[$field] ?? '')) {
                        return false;
                    }
                }
            }

            return true;
        }

        return match ($input['kind']) {
            'string' => is_string($value),
            'boolean' => is_bool($value),
            'Image' => is_int($value),
            'Link' => is_array($value)
                && is_string($value['type'] ?? null)
                && (is_int($value['value'] ?? null) || is_string($value['value'] ?? null))
                && is_string($value['label'] ?? ''),
            default => false,
        };
    }

    public function validate($args)
    {
        $errors = new ErrorList();
        $input = $args['component'] ?? [];
        foreach ($this->params() as $param) {
            if ($param['type'] === 'string' && !$param['optional'] && trim((string) ($input[$param['name']] ?? '')) === '') {
                $errors->add(t('%s is required.', $param['name']));
            }
        }

        return $errors;
    }

    public function save($args)
    {
        // Imported content (CIF) carries the stored JSON as it is.
        if (!isset($args['component']) && isset($args['data'])) {
            parent::save(['data' => $args['data']]);

            return;
        }
        $input = $args['component'] ?? [];
        $data = [];
        foreach ($this->params() as $param) {
            $name = $param['name'];
            $kind = self::input($param)['kind'] ?? null;
            if ($kind === 'string') {
                $value = trim((string) ($input[$name] ?? ''));
                if ($value !== '' || !$param['optional']) {
                    $data[$name] = $value;
                }
            } elseif ($kind === 'boolean') {
                $data[$name] = !empty($input[$name]);
            } elseif ($kind === 'rows') {
                $rows = [];
                foreach ((array) ($input[$name] ?? []) as $row) {
                    $row = array_map(fn ($v) => trim((string) $v), (array) $row);
                    if (implode('', $row) !== '') {
                        $rows[] = $row;
                    }
                }
                $data[$name] = $rows;
            } elseif ($kind === 'Image') {
                $fID = (int) ($args["component__$name"] ?? 0);
                if ($fID > 0) {
                    $data[$name] = $fID;
                }
            } elseif ($kind === 'Link') {
                [$type, $value] = $this->app->make(DestinationPicker::class)->decode("component__$name", self::LINK_PICKERS, null, null, $args);
                $label = trim((string) ($args["component__{$name}_label"] ?? ''));
                if ($type !== null && $type !== 'none' && $value) {
                    $data[$name] = ['type' => $type, 'value' => $value, 'label' => $label];
                }
            }
        }
        parent::save(['data' => json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
    }

    /** Text for Concrete's page search: text inputs, rows and link labels, not URLs or IDs. */
    public function getSearchableContent()
    {
        $values = $this->values();
        $text = [];
        foreach ($this->params() as $param) {
            $value = $values[$param['name']] ?? null;
            $kind = self::input($param)['kind'] ?? null;
            if ($kind === 'string' && is_string($value)) {
                $text[] = $value;
            } elseif ($kind === 'rows' && is_array($value)) {
                foreach ($value as $row) {
                    $text[] = implode(' ', (array) $row);
                }
            } elseif ($kind === 'Link' && is_array($value)) {
                $text[] = $value['label'] ?? '';
            }
        }

        return implode(' ', array_filter($text));
    }

    /** The stored data, as the form uses it, without values that do not match their param's type. */
    protected function values(): array
    {
        $values = json_decode((string) $this->data, true);
        if (!is_array($values)) {
            return [];
        }
        foreach ($this->params() as $param) {
            if (array_key_exists($param['name'], $values) && !self::matches($param, $values[$param['name']])) {
                unset($values[$param['name']]);
            }
        }

        return $values;
    }

    /** The stored data, as the template receives it. */
    protected function templateData(): array
    {
        $values = $this->values();
        foreach ($this->params() as $param) {
            $name = $param['name'];
            if (!isset($values[$name])) {
                continue;
            }
            $kind = self::input($param)['kind'] ?? null;
            if ($kind === 'Image') {
                $image = $this->image((int) $values[$name]);
                if ($image === null) {
                    unset($values[$name]);
                } else {
                    $values[$name] = $image;
                }
            } elseif ($kind === 'Link') {
                $href = $this->href($values[$name]);
                if ($href === '') {
                    unset($values[$name]);
                } else {
                    $values[$name] = ['href' => $href, 'label' => $values[$name]['label'] ?? ''];
                }
            }
        }

        return $values;
    }

    /** @return array{src: string, alt: string}|null */
    private function image(int $fID): ?array
    {
        $file = $fID > 0 ? File::getByID($fID) : null;
        $version = $file ? $file->getApprovedVersion() : null;
        if (!$version) {
            return null;
        }

        // SPIKE: the alt text is the file's title (where it should come from is not decided, ADR 0025).
        return ['src' => (string) $version->getRelativePath(), 'alt' => (string) $version->getTitle()];
    }

    private function href(array $link): string
    {
        $value = $link['value'] ?? null;
        switch ($link['type'] ?? null) {
            case 'page':
                $page = Page::getByID((int) $value);

                if (!$page || $page->isError()) {
                    return '';
                }
                $url = (string) Url::to($page);

                // Without a request (CLI), the home page's URL is empty: use the site root.
                return $url === '' ? '/' : $url;
            case 'file':
                $file = File::getByID((int) $value);
                $version = $file ? $file->getApprovedVersion() : null;

                return $version ? (string) $version->getRelativePath() : '';
            case 'external_url':
                return (string) $this->app->make('helper/security')->sanitizeURL((string) $value);
        }

        return '';
    }

    /** @return array<int, array{name: string, type: string, optional: bool, description: string}> */
    protected function params(): array
    {
        return $this->doc()['params'] ?? [];
    }

    private function doc(): array
    {
        $file = Components::dir() . "/{$this->component}.doc.json";
        $doc = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;

        return is_array($doc) ? $doc : [];
    }
}
