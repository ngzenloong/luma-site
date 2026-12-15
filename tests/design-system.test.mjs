import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import ts from 'typescript';
import postcss from 'postcss';
import { literalToken, milliseconds, pixels } from '../src/ui/foundations/css-values.ts';
import { literalLength, misplacedSize } from '../src/ui/foundations/style-rules.ts';

const sourceFiles = ['src', '.storybook'].flatMap((root) =>
  readdirSync(root, { recursive: true }).map((name) => join(root, name)),
);
const styles = sourceFiles
  .filter((name) => name.endsWith('.css'))
  .map((file) => [file, readFileSync(file, 'utf8')]);
const foundations = 'src/ui/foundations/';
const scriptNames = sourceFiles.filter((name) => /\.tsx?$/.test(name));
const program = ts.createProgram(scriptNames, {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  noEmit: true,
});
const scripts = scriptNames.map((file) => program.getSourceFile(file));

function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
}

// The owning component may style its slots. Consumers only get its public props.
const controlSheets = new Map([
  ['btn', 'src/ui/button/button.css'],
  ['icon-button', 'src/ui/button/button.css'],
  ['choice', 'src/ui/button/choice-button.css'],
  ['field', 'src/ui/field/field.css'],
  ['link', 'src/ui/link/link.css'],
  ['slider', 'src/ui/slider/slider.css'],
  ['status', 'src/ui/status/status.css'],
  ['view-switcher', 'src/ui/view-switcher/view-switcher.css'],
  ['mini-row', 'src/workspace/tools/tool-row.css'],
]);

test('shared controls own their appearance across site, app and component previews', () => {
  const owners = new Set([...controlSheets.values(), 'src/rendering/light-forms/bot.css']);
  for (const [file, css] of styles) {
    for (const [, slot] of css.matchAll(/\[\s*data-ui\s*=\s*['"]?([\w-]+)/g)) {
      const owner = controlSheets.get(slot);
      if (owner) assert.equal(file, owner, file + ' styles ' + slot + ' outside ' + owner);
    }
    if (!owners.has(file))
      assert.doesNotMatch(
        css,
        /\[\s*data-(?:variant|align|size|icon-size|tone|density|service-status)(?=[\s=\]])/,
        file,
      );
    if (file !== 'src/ui/button/button.css')
      assert.doesNotMatch(
        css,
        /\[\s*data-service-status\b|--(?:control-icon-size|icon-button-width|icon-button-height|button-height|button-pad|button-border)\s*:/,
        file,
      );
    if (file !== 'src/ui/icon.css')
      assert.doesNotMatch(css, /\[\s*data-(?:glyph|icon)(?=[\s=\]])|--glyph-size\s*:/, file);
    if (file !== 'src/ui/wordmark.css')
      assert.doesNotMatch(css, /\.brand-(?:type|period)\b|\[\s*data-wordmark\b/, file);
    if (file !== 'src/ui/control-label.css')
      assert.doesNotMatch(css, /\[data-control-label\]|\.control-label-(?:run|baseline)\b/, file);
    if (file !== 'src/ui/field/field.css')
      assert.doesNotMatch(css, /\[\s*data-field-frame\b/, file);
    if (file === 'src/workspace/modal.css') assert.doesNotMatch(css, /\btextarea\b/, file);
    if (file === 'src/content/editor/editor.css')
      assert.doesNotMatch(css, /\.editor-grid\s+nav\s+(?:button|\[aria-pressed\b)/, file);
    if (file === 'src/workspace/output/output.css')
      assert.doesNotMatch(css, /\.preview-actions\s+button\b/, file);
    if (file !== 'src/rendering/light-forms/bot.css')
      assert.doesNotMatch(css, /\.bot-slot\b|--bot-size\s*:/, file);
    if (file !== 'src/workspace/toolbar/toolbar.css')
      assert.doesNotMatch(
        css,
        /\.(?:window-bar|window-actions|playhead|playback-control|window-brand)\b/,
        file,
      );
    if (file !== 'src/ui/status/status.css') assert.doesNotMatch(css, /\.status-spinner\b/, file);
    if (file === '.storybook/specimens.css')
      assert.doesNotMatch(
        css,
        /\.(?:brand|lead|reel-window|opening-headline|opening-lead)\b/,
        file,
      );
    if (file !== foundations + 'globals.css') assert.doesNotMatch(css, /!important\b/, file);
  }
});

test('Storybook radio controls offer at least two distinct choices', () => {
  for (const script of scripts.filter(({ fileName }) => /\.stories\.tsx?$/.test(fileName))) {
    walk(script, (node) => {
      if (!ts.isObjectLiteralExpression(node)) return;
      const props = node.properties.filter(ts.isPropertyAssignment);
      const value = (name) => props.find((p) => p.name.text === name)?.initializer;
      const control = value('control');
      const options = value('options');
      if (!control || !options || !ts.isArrayLiteralExpression(options)) return;
      const type = ts.isObjectLiteralExpression(control)
        ? control.properties.find((p) => ts.isPropertyAssignment(p) && p.name.text === 'type')
            ?.initializer
        : control;
      if (!['radio', 'inline-radio'].includes(type?.text)) return;
      if (options.elements.some(ts.isSpreadElement)) return;
      const choices = new Set(options.elements.map((item) => item.text ?? item.getText(script)));
      const { line } = script.getLineAndCharacterOfPosition(options.getStart(script));
      assert.ok(
        choices.size > 1,
        script.fileName + ':' + (line + 1) + ' needs a second option or a fixed prop',
      );
    });
  }
});

// Resolve same-selector and inherited token definitions. A local definition shadows
// the root. Keep responsive overrides in their own conditional context.
function checkTokenUsage(stylesheets) {
  const definitions = new Map();
  const uses = [];
  for (const [file, css] of stylesheets) {
    postcss.parse(css, { from: file }).walkDecls((decl) => {
      const scopes = [];
      const conditions = [];
      for (let parent = decl.parent; parent; parent = parent.parent) {
        if (parent.type === 'rule') scopes.push(parent.selectors);
        if (parent.type === 'atrule') conditions.push(parent.name + ' ' + parent.params);
      }
      const entry = {
        file,
        line: decl.source.start.line,
        scopes,
        conditions,
        prop: decl.prop,
        value: decl.value,
      };
      if (decl.prop.startsWith('--')) {
        if (!definitions.has(decl.prop)) definitions.set(decl.prop, []);
        definitions.get(decl.prop).push(entry);
      }
      if (
        /^(?:--|margin|padding|inset|gap|column-gap|row-gap|top|bottom|left|right|(?:max-|min-)?(?:height|block-size))/.test(
          decl.prop,
        )
      )
        uses.push(entry);
    });
  }

  function resolve(name, use) {
    const defs = definitions.get(name) ?? [];
    // A responsive override can be active even when the consuming rule has
    // no media query. Follow every applicable definition in that case.
    for (const scope of [...use.scopes, [':root']]) {
      const matches = defs.filter((d) => d.scopes[0]?.some((s) => scope.includes(s)));
      if (!matches.length) continue;
      const base = matches.findLast((d) => d.conditions.every((c) => use.conditions.includes(c)));
      const variants = matches.filter((d) => d.conditions.some((c) => !use.conditions.includes(c)));
      if (base) return [base, ...variants];
      if (variants.length) return variants;
    }
    // A child can inherit a variable declared on its ancestor. Never combine
    // unrelated sibling definitions simply because the names match.
    return defs.filter((d) =>
      d.scopes[0]?.some((s) =>
        use.scopes.some((group) => group.some((value) => value.startsWith(s + ' '))),
      ),
    );
  }
  function visit(decl, property, path, source) {
    const message = () =>
      source.file +
      ':' +
      source.line +
      ' ' +
      property +
      ' via ' +
      path.map((d) => d.prop).join(' -> ') +
      ' ' +
      decl.value;
    if (misplacedSize(property, decl.value, source.value)) assert.fail(message());
    if (
      /^(?:max-|min-)?(?:height|block-size)$/.test(property) &&
      /^var\(--[\w-]+-width(?:-|\))/.test(decl.value)
    )
      assert.fail(message());
    for (const [, name] of decl.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
      for (const target of resolve(name, decl)) {
        if (path.includes(target)) assert.fail('Token cycle: ' + message());
        visit(target, property, [...path, target], source);
      }
    }
  }
  for (const decl of uses) visit(decl, decl.prop, [decl], decl);
}

test('spacing and height follow token aliases without crossing component scopes', () => {
  checkTokenUsage(styles);
  const check = (css) => checkTokenUsage([['example.css', css]]);
  assert.throws(
    () => check(':root{--a:var(--b);--b:var(--glyph-lg)} .item{gap:var(--a)}'),
    /gap.*--glyph-lg/,
  );
  assert.throws(() => check('.a{--x:var(--y);--y:var(--x)}'), /Token cycle/);
  assert.throws(
    () => check('.parent {--size:var(--glyph-md)} .parent .child{padding:var(--size)}'),
    /--glyph-md/,
  );
  assert.throws(
    () =>
      check(
        ':root{--space:var(--space-2)} @media (width < 500px){:root{--space:var(--dot-sm)}} .item{gap:var(--space)}',
      ),
    /--dot-sm/,
  );
  check('.a{--x:var(--glyph-sm)} .b{--x:var(--space-3);gap:var(--x)}');
  check(':root{--x:var(--glyph-lg)} .b{--x:var(--space-2);gap:var(--x)}');
});

test('shared controls own React Aria imports and keep feature logic outside UI', () => {
  const owners = new Map([
    ['Button', 'src/ui/button/Button.tsx'],
    ...['Tab', 'Tabs', 'TabList', 'TabPanel'].map((name) => [
      name,
      'src/ui/view-switcher/ViewSwitcher.tsx',
    ]),
    ['Link', 'src/ui/link/Link.tsx'],
    ['TextField', 'src/ui/field/Field.tsx'],
    ['Input', 'src/ui/field/Field.tsx'],
    ['TextArea', 'src/ui/field/Field.tsx'],
  ]);
  for (const script of scripts) {
    const file = relative('.', script.fileName);
    for (const declaration of script.statements.filter(ts.isImportDeclaration)) {
      const source = declaration.moduleSpecifier.text;
      if (
        file.startsWith('src/ui/') &&
        !file.includes('/foundations/') &&
        !file.includes('.stories.')
      )
        assert.doesNotMatch(source, /\/(?:workspace|landing|demo|content|rendering)\//, file);
      if (!/^react-aria-components(?:\/|$)/.test(source)) continue;
      const bindings = declaration.importClause?.namedBindings;
      if (!bindings) continue;
      assert.ok(ts.isNamedImports(bindings), file);
      for (const specifier of bindings.elements) {
        const name = (specifier.propertyName ?? specifier.name).text;
        if (owners.has(name)) assert.equal(file, owners.get(name), name + ' imported by ' + file);
      }
    }
  }
});
test('component colors, spacing and animation timing come from the shared tokens', () => {
  for (const [file, css] of styles) {
    if (
      file.startsWith(foundations) &&
      /\/(metrics|palette|shape|tokens|motion|typography)\.css$/.test(file)
    )
      continue;
    assert.doesNotMatch(
      css,
      /(?:font(?:-weight)?:\s*\d{3}\b|letter-spacing:\s*-?[\d.]+em|(?:opacity|scale):\s*\d*\.\d+)/,
      file,
    );
    assert.doesNotMatch(
      css,
      literalLength,
      file + ' uses a literal length outside the foundations',
    );
    assert.doesNotMatch(css, /(?:brightness|saturate|contrast)\(\d*\.\d+|--hue:\s*-?\d+deg/, file);
    assert.doesNotMatch(css, /#[\da-f]{3,8}\b|\b(?:rgb|oklch|hsl)\(/i, file);
    assert.doesNotMatch(css, /\b\d+(?:\.\d+)?(?:ms|s)\b|cubic-bezier\(/, file);
  }
});

test('shared CSS variables resolve to a token, local value or a runtime property', () => {
  const definitions = styles.map(([, css]) => css).join('\n');
  const names = new Set(
    Array.from(definitions.matchAll(/(?:^|[;{}])\s*(--[\w-]+)\s*:/gm), (match) => match[1]),
  );
  function record(name) {
    if (name && ts.isStringLiteralLike(name) && name.text.startsWith('--')) names.add(name.text);
  }
  for (const script of scripts) {
    walk(script, (node) => {
      if (ts.isPropertyAssignment(node)) record(node.name);
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === 'setProperty'
      )
        record(node.arguments[0]);
    });
  }
  for (const [file, css] of styles) {
    for (const [, key] of css.matchAll(/var\(\s*(--[\w-]+)\s*[,)]/g)) {
      assert.ok(names.has(key), file + ' uses an undefined property ' + key);
    }
  }
});

test('shared UI components do not take consumer class or style overrides', () => {
  const checker = program.getTypeChecker();
  function checkProp(exported, name, location) {
    if (exported !== 'PressButton' && exported !== 'Form')
      assert.doesNotMatch(
        name,
        /^data-(?:ui|variant|align|size|icon-size|tone|density|service-status|wordmark|glyph)$/,
        location + ' bypasses the component API',
      );
    assert.ok(!['className', 'style', 'render'].includes(name), location);
  }
  const controls =
    /^(?:Button|Link|ChoiceButton|IconButton|PressButton|ViewSwitcher|Field|Form|Icon|IconSwap|Toolbar|ControlLabel|Bot|Status|Wordmark|BrandText|Slider|ToolRow)$/;
  for (const script of scripts.filter((file) => file.fileName.endsWith('.tsx'))) {
    assert.doesNotMatch(script.text, /\bclassName\??\s*:\s*(?:string|ClassValue)/, script.fileName);
    walk(script, (node) => {
      if (!ts.isJsxOpeningElement(node) && !ts.isJsxSelfClosingElement(node)) return;
      assert.notEqual(
        node.tagName.text,
        'button',
        script.fileName + ' should use a shared press control',
      );
      const symbol = checker.getTypeAtLocation(node.tagName).getSymbol();
      const owner = symbol?.valueDeclaration?.getSourceFile();
      const exported =
        owner && !owner.isDeclarationFile && controls.test(symbol.name) ? symbol.name : undefined;
      for (const prop of node.attributes.properties) {
        if (exported && ts.isJsxSpreadAttribute(prop)) {
          const type = checker.getTypeAtLocation(prop.expression);
          for (const branch of type.isUnion() ? type.types : [type]) {
            assert.ok(
              !(branch.flags & ts.TypeFlags.Any) && !branch.getStringIndexType(),
              script.fileName + ' <' + exported + '> spread must have known props',
            );
            for (const key of branch.getProperties()) {
              const value = checker.getNonNullableType(
                checker.getTypeOfSymbolAtLocation(key, prop),
              );
              if (!(value.flags & ts.TypeFlags.Never))
                checkProp(
                  exported,
                  key.name,
                  script.fileName + ' <' + exported + '> spread ' + key.name,
                );
            }
          }
        }
        if (!ts.isJsxAttribute(prop) || !ts.isIdentifier(prop.name)) continue;
        const name = prop.name.text;
        const location = script.fileName + ' <' + node.tagName.text + '> ' + name;
        if (name === 'data-ui' && prop.initializer) {
          const slot = ts.isJsxExpression(prop.initializer)
            ? prop.initializer.expression
            : prop.initializer;
          const owner = slot && ts.isStringLiteralLike(slot) && controlSheets.get(slot.text);
          if (owner)
            assert.equal(
              dirname(relative('.', script.fileName)),
              dirname(owner),
              location + ' reuses a private slot',
            );
        }
        if (exported) {
          checkProp(exported, name, location);
          if (
            (exported === 'Icon' || exported === 'IconSwap') &&
            name === 'size' &&
            prop.initializer &&
            ts.isJsxExpression(prop.initializer) &&
            prop.initializer.expression
          )
            assert.ok(!ts.isNumericLiteral(prop.initializer.expression), location);
        }
        if (name !== 'style' || !prop.initializer || !ts.isJsxExpression(prop.initializer))
          continue;
        const expression = prop.initializer.expression;
        const object =
          expression && ts.isAsExpression(expression) ? expression.expression : expression;
        if (!object || !ts.isObjectLiteralExpression(object)) continue;
        for (const field of object.properties.filter(ts.isPropertyAssignment)) {
          const value = field.initializer;
          assert.ok(!ts.isNumericLiteral(value), location + ' ' + field.name.getText(script));
          if (ts.isStringLiteralLike(value))
            assert.doesNotMatch(
              value.text,
              /#[\da-f]{3,8}\b|\b(?:rgb|oklch|hsl)\(|\d(?:px|rem|em|ms)\b/i,
              location,
            );
        }
      }
    });
  }
});

test('shell appearances share CSS literals and numeric consumers enforce their units', () => {
  const palette = readFileSync(join(foundations, 'palette.css'), 'utf8');
  assert.match(literalToken(palette, '--paper'), /^#[\da-f]+$/i);
  assert.throws(() => literalToken(palette, '--ui-base'), /literal value/);
  assert.equal(pixels(' 24px '), 24);
  assert.equal(pixels('0'), 0);
  assert.throws(() => pixels('2rem'), /length in px/);
  assert.equal(milliseconds(' 180ms '), 180);
  assert.equal(milliseconds('.15s'), 150);
  assert.throws(() => milliseconds('150'), /duration/);
  const manager = readFileSync('.storybook/manager.ts', 'utf8');
  const document = readFileSync('src/app/document.tsx', 'utf8');
  assert.doesNotMatch(manager, /#[\da-f]{3,8}\b|(?:app|input)BorderRadius:\s*\d/i);
  assert.doesNotMatch(document, /name="theme-color"\s+content="/);
});

test('visible control size and touch area are independent across all three scales', () => {
  const tokens = readFileSync(foundations + 'tokens.css', 'utf8');
  for (const scale of ['desktop', 'tablet', 'phone'])
    assert.ok(tokens.includes("data-control-scale='" + scale + "'"));
  for (const name of [
    'control-height-sm',
    'control-height-md',
    'control-height-lg',
    'control-glyph-lg',
    'field-size',
    'send-size',
    'toolbar-track',
    'tab-size',
  ]) {
    const direct = tokens.match(new RegExp('--' + name + ': ([^;]+)'))?.[1];
    const alias = direct?.match(/^var\((--[\w-]+)\)$/)?.[1];
    const value = alias ? tokens.match(new RegExp(alias + ': ([^;]+)'))?.[1] : direct;
    assert.ok(value?.includes('var(--scale-step)'), name);
  }
  assert.match(tokens, /--target-touch: 44px/);
});

test('Brand, Skills and the foundation overview use shared links, icons and controls', () => {
  const pages = scripts.filter(
    ({ fileName }) =>
      relative('.', fileName).startsWith('src/studies/') ||
      fileName.endsWith('/Foundations.stories.tsx'),
  );
  assert.ok(pages.length);
  for (const { fileName, text } of pages) {
    assert.doesNotMatch(text, /[\u2190-\u21ff]/u, fileName);
    assert.doesNotMatch(text, /<(?:svg|a|select|textarea|summary|button)\b/, fileName);
    assert.doesNotMatch(text, /<input\b(?![^>]*\bhidden\b)/, fileName);
  }
  for (const [file, css] of styles) {
    if (file.startsWith('src/studies/'))
      assert.doesNotMatch(css, /\s(?:button|input|select|summary|a|svg)(?:\s|:|\[|\{)/, file);
  }
});
