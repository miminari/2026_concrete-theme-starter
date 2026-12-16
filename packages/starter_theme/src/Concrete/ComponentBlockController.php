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
 *
 * What the template does with a param also counts (see printedNames()):
 * - A param it prints unescaped ({{{name}}}, {{&name}}) gets no input and is never
 *   passed to the template, whatever its type: the form has no input for HTML.
 * - A string it prints in a URL attribute (href, src, …) is a URL: it must be relative
 *   or have a scheme in URL_SCHEMES (isSafeUrl()), or it is not passed to the template.
 *   Rows with a field printed in a URL attribute get no input. A Link's external URL
 *   is checked the same way.
 */
abstract class ComponentBlockController extends BlockController
{
    /** Destinations a Link can point to. */
    public const LINK_PICKERS = ['none', 'page', 'file', 'external_url' => ['maxlength' => 255]];

    /** Schemes a URL from the block's data may have. A relative URL (no scheme) is allowed too. */
    public const URL_SCHEMES = ['http', 'https'];

    /** Attributes whose value is a URL (matched as a whole name, so href also matches xlink:href). */
    public const URL_ATTRIBUTES = ['href', 'src', 'action', 'formaction', 'data', 'poster', 'cite'];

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
     * How the form edits a param: string, url, boolean, rows, Image, Link, or null (not supported).
     * $param may have raw and url (see params()).
     *
     * @return array{kind: string, fields?: string[]}|null
     */
    public static function input(array $param): ?array
    {
        if (!empty($param['raw'])) {
            return null;
        }
        $type = $param['type'];
        if ($type === 'string' && !empty($param['url'])) {
            return ['kind' => 'url'];
        }
        if (in_array($type, ['string', 'boolean', 'Image', 'Link'], true)) {
            return ['kind' => $type];
        }
        // Array<{label: string, note: string}>
        if (preg_match('/^Array<\{(.+)\}>$/', $type, $m)) {
            if (!empty($param['url'])) {
                return null;
            }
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

    public function validate($args)
    {
        $errors = new ErrorList();
        $input = $args['component'] ?? [];
        foreach ($this->params() as $param) {
            $kind = self::input($param)['kind'] ?? null;
            if ($kind !== 'string' && $kind !== 'url') {
                continue;
            }
            $value = trim((string) ($input[$param['name']] ?? ''));
            if ($value === '' && !$param['optional']) {
                $errors->add(t('%s is required.', $param['name']));
            } elseif ($kind === 'url' && !self::isSafeUrl($value)) {
                $errors->add(t('%s must be a relative URL or start with http:// or https://.', $param['name']));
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
            if ($kind === 'string' || $kind === 'url') {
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

    /** The stored data, as the form uses it. */
    protected function values(): array
    {
        $values = json_decode((string) $this->data, true);

        return is_array($values) ? $values : [];
    }

    /**
     * The stored data, as the template receives it. Only params the form edits are passed,
     * so data that did not come from the form (imported from CIF, or saved before a
     * template changed) cannot reach a param printed unescaped, and an unsafe URL is left out.
     */
    protected function templateData(): array
    {
        $values = $this->values();
        $data = [];
        foreach ($this->params() as $param) {
            $name = $param['name'];
            $kind = self::input($param)['kind'] ?? null;
            if (!isset($values[$name]) || $kind === null) {
                continue;
            }
            $value = $values[$name];
            if ($kind === 'url') {
                $value = is_string($value) && self::isSafeUrl($value) ? $value : null;
            } elseif ($kind === 'Image') {
                $value = $this->image((int) $value);
            } elseif ($kind === 'Link') {
                $href = is_array($value) ? $this->href($value) : '';
                $value = $href === '' ? null : ['href' => $href, 'label' => $value['label'] ?? ''];
            }
            if ($value !== null) {
                $data[$name] = $value;
            }
        }

        return $data;
    }

    /**
     * Whether a URL from the block's data may be printed in a URL attribute: a relative
     * URL, or one with a scheme in URL_SCHEMES. Browsers ignore control characters and
     * spaces around a scheme, and tabs and newlines in it ("java\tscript:"), so
     * they are removed before the scheme is read.
     */
    public static function isSafeUrl(string $url): bool
    {
        $url = (string) preg_replace('/[\x00-\x20\x7F]+/', '', $url);
        // The scheme is what comes before the first ":", unless a "/", "?" or "#" comes first.
        if (!preg_match('/^([^\/?#]*?):/', $url, $m)) {
            return true;
        }

        return in_array(strtolower($m[1]), self::URL_SCHEMES, true);
    }

    /**
     * The names a template prints unescaped ({{{…}}}, {{&…}}) and the names it prints in
     * the value of a URL attribute (URL_ATTRIBUTES). Every name in an expression counts
     * (image.src gives image and src), wherever it is (also inside {{#each}}), so a name
     * may be counted where it is not meant, but is not missed. Comments are skipped.
     * Partials ({{> name}}) are not read: a string passed to a partial is not checked.
     *
     * @return array{raw: string[], url: string[]}
     */
    public static function printedNames(string $template): array
    {
        $template = (string) preg_replace('/\{\{!--.*?--\}\}|\{\{![^}]*\}\}/s', '', $template);
        $names = function (string $expression): array {
            preg_match_all('/[A-Za-z_][\w-]*/', $expression, $m);

            return $m[0];
        };
        $raw = [];
        preg_match_all('/\{\{~?[{&]([^}]*)\}/', $template, $m);
        foreach ($m[1] as $expression) {
            array_push($raw, ...$names($expression));
        }
        $url = [];
        $attributes = implode('|', self::URL_ATTRIBUTES);
        // The value, quoted or not. An expression in it ({{…}}) may contain quotes.
        $valuePattern = '"(?:\{\{.*?\}\}|[^"])*"|\'(?:\{\{.*?\}\}|[^\'])*\'|(?:\{\{.*?\}\}|[^\s>"\'])+';
        preg_match_all('/(?<![\w-])(?:' . $attributes . ')\s*=\s*(' . $valuePattern . ')/is', $template, $m);
        foreach ($m[1] as $value) {
            preg_match_all('/\{\{(.*?)\}\}/s', $value, $e);
            foreach ($e[1] as $expression) {
                array_push($url, ...$names($expression));
            }
        }

        return ['raw' => array_values(array_unique($raw)), 'url' => array_values(array_unique($url))];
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
                // sanitizeURL only removes characters that a URL may not have; it keeps javascript:.
                $url = (string) $this->app->make('helper/security')->sanitizeURL((string) $value);

                return self::isSafeUrl($url) ? $url : '';
        }

        return '';
    }

    /**
     * The template's @param, each with raw and url: whether the template prints the param
     * unescaped, and whether it prints it in a URL attribute (printedNames()). Both are
     * read by name: the param's name, and the field names of its type (Array<{label: string}>).
     *
     * @return array<int, array{name: string, type: string, optional: bool, description: string, raw: bool, url: bool}>
     */
    protected function params(): array
    {
        $file = Components::dir() . "/{$this->component}.html";
        $printed = self::printedNames(is_file($file) ? (string) file_get_contents($file) : '');
        $params = [];
        foreach ($this->doc()['params'] ?? [] as $param) {
            preg_match_all('/(\w+)\s*:/', $param['type'], $fields);
            $names = [$param['name'], ...$fields[1]];
            $params[] = $param + [
                'raw' => array_intersect($names, $printed['raw']) !== [],
                'url' => array_intersect($names, $printed['url']) !== [],
            ];
        }

        return $params;
    }

    private function doc(): array
    {
        $file = Components::dir() . "/{$this->component}.doc.json";
        $doc = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;

        return is_array($doc) ? $doc : [];
    }
}
