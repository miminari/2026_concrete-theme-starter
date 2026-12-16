<?php
/**
 * SPIKE (docs/adr/0025): the form of a component block, built from the
 * component's @param (see ComponentBlockController::input()).
 * Text, checkboxes and rows are posted as component[<name>]; Concrete's image
 * selector and destination picker as component__<name>…, because they need flat names.
 */
use Concrete\Core\File\File;
use Concrete\Core\Form\Service\DestinationPicker\DestinationPicker;
use Concrete\Package\StarterTheme\ComponentBlockController;

defined('C5_EXECUTE') or die('Access Denied.');

/** @var array<int, array{name: string, type: string, optional: bool, description: string, raw: bool, url: bool}> $params */
/** @var array<string, mixed> $values */
$form = app('helper/form');
foreach ($params as $param) {
    $name = $param['name'];
    $input = ComponentBlockController::input($param);
    $kind = $input['kind'] ?? null;
    $value = $values[$name] ?? null;
    $id = 'component-' . $name;
    $label = h($name) . ($param['optional'] ? '' : ' *');
    ?>
    <div class="form-group mb-4">
        <?php if ($kind === null) { ?>
            <p class="text-muted"><code><?= h($name) ?></code> (<?= h($param['type']) ?>): <?= empty($param['raw']) ? t('not supported by the form yet.') : t('printed as HTML, not supported by the form.') ?></p>
        <?php } elseif ($kind === 'boolean') { ?>
            <div class="form-check">
                <?= $form->checkbox("component[$name]", 1, !empty($value), ['id' => $id]) ?>
                <label class="form-check-label" for="<?= h($id) ?>"><?= h($name) ?></label>
            </div>
        <?php } elseif ($kind === 'string' || $kind === 'url') { ?>
            <label class="form-label" for="<?= h($id) ?>"><?= $label ?></label>
            <?= $form->text("component[$name]", (string) ($value ?? ''), ['id' => $id]) ?>
        <?php } elseif ($kind === 'rows') { ?>
            <span class="form-label d-block"><?= $label ?></span>
            <?php $rows = is_array($value) ? $value : [];
            for ($i = 0; $i < count($rows) + ComponentBlockController::EXTRA_ROWS; $i++) { ?>
                <div class="d-flex gap-2 mb-1">
                    <?php foreach ($input['fields'] as $field) { ?>
                        <?= $form->text("component[$name][$i][$field]", (string) ($rows[$i][$field] ?? ''), ['placeholder' => $field, 'aria-label' => "$name $field " . ($i + 1)]) ?>
                    <?php } ?>
                </div>
            <?php } ?>
        <?php } elseif ($kind === 'Image') { ?>
            <span class="form-label d-block"><?= $label ?></span>
            <?= app('helper/concrete/file_manager')->image($id, "component__$name", t('Choose Image'), $value ? File::getByID((int) $value) : null) ?>
        <?php } elseif ($kind === 'Link') { ?>
            <span class="form-label d-block"><?= $label ?></span>
            <?= app(DestinationPicker::class)->generate("component__$name", ComponentBlockController::LINK_PICKERS, $value['type'] ?? 'none', $value['value'] ?? null) ?>
            <label class="form-label mt-2" for="<?= h($id) ?>-label"><?= t('Label') ?></label>
            <?= $form->text("component__{$name}_label", (string) ($value['label'] ?? ''), ['id' => "$id-label"]) ?>
        <?php } ?>
        <?php if ($param['description'] !== '') { ?>
            <div class="form-text"><?= h($param['description']) ?></div>
        <?php } ?>
    </div>
    <?php
}
