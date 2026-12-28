import type { TemplateEntry, UiCategoryId } from './types';

export type { UiCategoryId };

export interface UiCategoryDefinition {
  readonly id: UiCategoryId;
  readonly label: string;
  readonly keywords: readonly string[];
  readonly featuredIds: readonly string[];
  readonly extraIds: readonly string[];
}

export interface UiCategoryGroup {
  readonly featured: readonly TemplateEntry[];
  readonly rest: readonly TemplateEntry[];
  readonly all: readonly TemplateEntry[];
}

export const UI_CATEGORIES: readonly UiCategoryDefinition[] = [
  {
    id: 'popular',
    label: 'よく使う',
    keywords: ['よく使う', '定番', '人気', 'popular'],
    featuredIds: [
      'language/node',
      'language/python',
      'language/go',
      'language/rust',
      'global/macos',
      'global/windows',
      'global/linux',
      'global/visualstudiocode',
      'global/jetbrains',
      'global/cursor',
      'global/zed',
      'language/nextjs',
      'language/swift',
      'language/flutter',
      'language/java',
      'language/ruby',
      'language/terraform',
    ],
    extraIds: [],
  },
  {
    id: 'web',
    label: 'Web 開発',
    keywords: ['web', 'ウェブ', 'フロントエンド', 'frontend', 'php', 'cms'],
    featuredIds: [
      'language/node',
      'language/nextjs',
      'community/javascript/vue',
      'language/angular',
      'language/deno',
      'language/bun',
      'language/nestjs',
      'language/sass',
      'language/firebase',
      'community/golang/hugo',
      'language/jekyll',
      'community/strapi',
      'language/wordpress',
      'language/laravel',
      'language/symfony',
      'language/elm',
    ],
    extraIds: [
      'language/rescript',
      'community/javascript/meteor',
      'community/hexo',
      'language/githubpages',
      'language/drupal',
      'community/php/drupal7',
      'language/cakephp',
      'language/codeigniter',
      'language/yii',
      'language/craftcms',
      'language/magento',
      'community/php/magento1',
      'community/php/magento2',
      'language/prestashop',
      'language/opencart',
      'language/joomla',
      'language/typo3',
      'language/extjs',
      'language/yeoman',
      'global/codekit',
      'language/concrete5',
      'language/episerver',
      'language/expressionengine',
      'language/fuelphp',
      'language/gwt',
      'language/kohana',
      'language/lemonstand',
      'language/lithium',
      'language/nanoc',
      'language/phalcon',
      'language/plone',
      'language/qooxdoo',
      'language/sugarcrm',
      'language/symphonycms',
      'language/textpattern',
      'language/zendframework',
      'community/php/bitrix',
      'community/php/jigsaw',
      'community/php/pimcore',
      'community/php/thinkphp',
      'community/php/codesniffer',
      'community/dotnet/kentico',
      'community/dotnet/umbraco',
      'community/dotnet/inforcms',
      'community/boxlang/coldbox',
      'community/cfml/coldbox',
      'language/cfwheels',
      'community/spfx',
    ],
  },
  {
    id: 'native',
    label: 'ネイティブアプリ',
    keywords: ['ネイティブ', 'アプリ', 'モバイル', 'mobile', 'ios', 'android', 'desktop'],
    featuredIds: [
      'language/swift',
      'global/xcode',
      'language/android',
      'language/kotlin',
      'language/flutter',
      'language/dart',
      'community/javascript/expo',
      'language/objective-c',
      'community/tauri',
      'community/javascript/cordova',
      'language/qt',
    ],
    extraIds: [
      'language/appceleratortitanium',
      'community/javascript/nwjs',
      'language/rhodesrhomobile',
      'language/delphi',
      'language/xojo',
      'community/b4x',
      'community/gnome/gnomeshellextension',
    ],
  },
  {
    id: 'backend',
    label: 'バックエンド・言語',
    keywords: ['バックエンド', 'サーバー', '言語', 'backend', 'server', 'language'],
    featuredIds: [
      'language/python',
      'language/go',
      'language/rust',
      'language/java',
      'language/ruby',
      'language/rails',
      'community/java/spring',
      'language/dotnet',
      'language/c',
      'language/c++',
      'language/elixir',
      'community/elixir/phoenix',
      'language/zig',
      'language/composer',
      'language/scala',
      'language/gradle',
    ],
    extraIds: [
      'language/maven',
      'language/clojure',
      'language/leiningen',
      'language/haskell',
      'language/perl',
      'language/lua',
      'language/luau',
      'language/gleam',
      'language/nim',
      'language/ocaml',
      'language/erlang',
      'language/ballerina',
      'language/d',
      'language/grails',
      'language/playframework',
      'global/sbt',
      'community/dotnet/core',
      'community/golang/go.allowlist',
      'community/java/jboss4',
      'community/java/jboss6',
      'language/jboss',
      'language/seamgen',
      'language/turbogears2',
      'language/raku',
      'language/racket',
      'community/racket',
      'language/scheme',
      'language/commonlisp',
      'language/elisp',
      'language/purescript',
      'language/moonbit',
      'language/fortran',
      'language/ada',
      'language/agda',
      'language/coq',
      'language/idris',
      'language/lean',
      'language/mercury',
      'language/opa',
      'language/smalltalk',
      'language/zephir',
      'community/v',
      'community/beef',
      'community/red',
      'community/move',
      'community/toit',
      'community/logtalk',
      'community/hol',
      'language/solidity-remix',
      'community/javascript/hardhat',
      'language/salesforce',
      'language/forcedotcom',
    ],
  },
  {
    id: 'os-tools',
    label: 'OS・ツール',
    keywords: ['os', 'ツール', 'mac', 'win', 'linux', 'git', 'tool'],
    featuredIds: [
      'global/macos',
      'global/windows',
      'global/linux',
      'global/mise',
      'global/virtualenv',
      'global/lefthook',
      'global/gpg',
      'global/archives',
      'global/backup',
      'global/agents',
      'global/ohmyopenagent',
      'global/tortoisegit',
    ],
    extraIds: [
      'global/patch',
      'global/diff',
      'global/tags',
      'global/svn',
      'global/mercurial',
      'global/cvs',
      'global/bazaar',
      'global/dropbox',
      'global/syncthing',
      'global/images',
      'global/putty',
      'global/jenv',
      'community/dotter',
      'community/openssl',
      'community/autoit',
      'community/exercism',
    ],
  },
  {
    id: 'editors',
    label: 'エディタ・IDE',
    keywords: ['エディタ', 'editor', 'ide', 'vscode', 'jetbrains'],
    featuredIds: [
      'global/visualstudiocode',
      'global/jetbrains',
      'global/cursor',
      'global/zed',
      'global/vim',
      'global/emacs',
      'global/sublimetext',
      'global/xcode',
      'language/visualstudio',
      'global/eclipse',
      'global/netbeans',
      'global/notepadpp',
    ],
    extraIds: [
      'global/textmate',
      'global/kate',
      'global/monodevelop',
      'global/anjuta',
      'global/cloud9',
      'global/dreamweaver',
      'global/kdevelop4',
      'global/lazarus',
      'global/slickedit',
      'global/darteditor',
      'global/bricxcc',
      'global/jdeveloper',
      'global/eiffelstudio',
      'global/ensime',
      'global/espresso',
      'global/flexbuilder',
      'global/metals',
      'global/momentics',
      'global/redcar',
      'global/al',
      'global/calabash',
    ],
  },
  {
    id: 'infra',
    label: 'クラウド・インフラ',
    keywords: ['クラウド', 'インフラ', 'cloud', 'infra', 'devops', 'aws', 'ci'],
    featuredIds: [
      'language/terraform',
      'community/opentofu',
      'community/terragrunt',
      'global/ansible',
      'language/packer',
      'global/vagrant',
      'community/aws/cdk',
      'community/aws/sam',
      'language/firebase',
      'language/nix',
      'community/bazel',
      'language/jenkins_home',
    ],
    extraIds: [
      'community/puppet',
      'language/chefcookbook',
      'language/appengine',
      'language/archlinuxpackages',
      'community/linux/flatpak',
      'community/linux/snap',
      'global/redis',
      'community/splunk',
      'global/otto',
      'global/ninja',
      'language/autotools',
      'language/scons',
      'language/waf',
      'language/gcov',
      'language/katalon',
      'language/testcomplete',
      'community/uipath',
      'language/ssdt-sqlproj',
      'language/oracleforms',
      'global/webmethods',
    ],
  },
  {
    id: 'game-embedded',
    label: 'ゲーム・組み込み',
    keywords: ['ゲーム', '組み込み', 'game', 'embedded', 'iot', 'cad', '3d'],
    featuredIds: [
      'language/unity',
      'language/unrealengine',
      'language/godot',
      'global/platformio',
      'community/embedded/esp-idf',
      'language/cmake',
      'language/ros',
      'community/ros2',
      'language/cuda',
      'language/kicad',
      'language/flaxengine',
      'community/python/renpy',
    ],
    extraIds: [
      'global/stm32cubeide',
      'community/embedded/uvision',
      'community/embedded/atmelstudio',
      'community/embedded/iar_ewarm',
      'community/embedded/microchip_mplab_x_ide',
      'language/iar',
      'language/sdcc',
      'language/adventuregamestudio',
      'language/processing',
      'language/touchdesigner',
      'language/vvvv',
      'language/dm',
      'language/eagle',
      'community/altiumdesigner',
      'community/freecad',
      'language/solidworks',
      'language/sketchup',
      'community/xilinx',
      'global/xilinxise',
      'global/psoccreator',
      'language/labview',
      'language/modelica',
      'language/modelsim',
      'language/twincat3',
      'language/lasal',
      'language/ecu.test',
      'language/hip',
      'community/lensstudio',
      'community/libogc',
      'community/automationstudio',
      'language/stella',
      'language/actionscript',
    ],
  },
  {
    id: 'data-docs',
    label: 'データ・文書',
    keywords: ['データ', '機械学習', '文書', 'ai', 'ml', 'data', 'docs', 'obsidian', 'office'],
    featuredIds: [
      'community/python/jupyternotebooks',
      'language/r',
      'language/julia',
      'language/tex',
      'language/langchain',
      'global/matlab',
      'global/octave',
      'community/obsidian/notesonly',
      'community/obsidian/notesandcoreconfiguration',
      'community/obsidian/notesandextendedconfiguration',
      'global/libreoffice',
      'global/microsoftoffice',
    ],
    extraIds: [
      'global/lyx',
      'language/scrivener',
      'global/stata',
      'community/gretl',
      'language/gitbook',
      'language/lilypond',
      'language/finale',
      'language/igorpro',
      'language/vba',
      'community/alteryx',
      'community/metatrader5',
      'community/nasaspecsintact',
      'community/python/nikola',
      'community/utau',
    ],
  },
];

export function isUiCategoryId(value: string): value is UiCategoryId {
  return UI_CATEGORIES.some((cat) => cat.id === value);
}

const NON_POPULAR_CATEGORIES = UI_CATEGORIES.filter((cat) => cat.id !== 'popular');
const CATEGORY_BY_ID = new Map<UiCategoryId, UiCategoryDefinition>(
  UI_CATEGORIES.map((cat) => [cat.id, cat]),
);

const EXPLICIT_MEMBER_IDS = new Set<string>();
for (const cat of NON_POPULAR_CATEGORIES) {
  for (const id of cat.featuredIds) EXPLICIT_MEMBER_IDS.add(id);
  for (const id of cat.extraIds) EXPLICIT_MEMBER_IDS.add(id);
}

const TEMPLATE_UI_CATEGORIES = new Map<string, UiCategoryDefinition[]>();
for (const cat of NON_POPULAR_CATEGORIES) {
  for (const id of [...cat.featuredIds, ...cat.extraIds]) {
    const list = TEMPLATE_UI_CATEGORIES.get(id) ?? [];
    list.push(cat);
    TEMPLATE_UI_CATEGORIES.set(id, list);
  }
}

function fallbackCategoryId(tpl: TemplateEntry): Exclude<UiCategoryId, 'popular'> {
  if (tpl.category === 'global') return 'os-tools';
  if (tpl.path.includes('/embedded/')) return 'game-embedded';
  if (tpl.path.includes('/AWS/')) return 'infra';
  if (tpl.path.includes('/JavaScript/') || tpl.path.includes('/PHP/')) return 'web';
  if (tpl.path.includes('/Obsidian/')) return 'data-docs';
  return 'backend';
}

export function getUiCategoriesForTemplate(tpl: TemplateEntry): readonly UiCategoryDefinition[] {
  const mapped = TEMPLATE_UI_CATEGORIES.get(tpl.id);
  if (mapped && mapped.length > 0) return mapped;
  const fallback = CATEGORY_BY_ID.get(fallbackCategoryId(tpl));
  return fallback ? [fallback] : [];
}

export function getTemplatesForUiCategory(
  categoryId: UiCategoryId,
  templates: readonly TemplateEntry[],
): UiCategoryGroup {
  const def = CATEGORY_BY_ID.get(categoryId) ?? UI_CATEGORIES[0];
  if (!def) {
    return { featured: [], rest: [], all: [] };
  }

  const byId = new Map<string, TemplateEntry>(templates.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const featured: TemplateEntry[] = [];
  const rest: TemplateEntry[] = [];

  for (const id of def.featuredIds) {
    const tpl = byId.get(id);
    if (tpl && !seen.has(tpl.id)) {
      seen.add(tpl.id);
      featured.push(tpl);
    }
  }

  if (def.id === 'popular') {
    return { featured, rest: [], all: featured };
  }

  for (const id of def.extraIds) {
    const tpl = byId.get(id);
    if (tpl && !seen.has(tpl.id)) {
      seen.add(tpl.id);
      rest.push(tpl);
    }
  }

  for (const tpl of templates) {
    if (seen.has(tpl.id) || EXPLICIT_MEMBER_IDS.has(tpl.id)) continue;
    if (fallbackCategoryId(tpl) === def.id) {
      seen.add(tpl.id);
      rest.push(tpl);
    }
  }

  return {
    featured,
    rest,
    all: [...featured, ...rest],
  };
}

export function searchTemplates(
  rawQuery: string,
  templates: readonly TemplateEntry[],
): readonly TemplateEntry[] {
  const q = rawQuery.trim().toLowerCase();
  if (q.length === 0) return [];

  const scored: { tpl: TemplateEntry; score: number }[] = [];

  for (const tpl of templates) {
    const name = tpl.name.toLowerCase();
    const id = tpl.id.toLowerCase();
    const path = tpl.path.toLowerCase();
    const baseName =
      path
        .split('/')
        .pop()
        ?.replace(/\.gitignore$/i, '') ?? '';

    let score = 0;
    if (name === q || baseName === q || id === q) {
      score = 100;
    } else if (name.startsWith(q) || baseName.startsWith(q)) {
      score = 80;
    } else if (name.includes(q) || baseName.includes(q)) {
      score = 60;
    } else if (path.includes(q) || id.includes(q)) {
      score = 40;
    } else {
      const uiCats = getUiCategoriesForTemplate(tpl);
      const matchesCategory = uiCats.some(
        (cat) =>
          cat.label.toLowerCase().includes(q) ||
          cat.keywords.some((kw) => kw.toLowerCase().includes(q)),
      );
      if (matchesCategory) {
        score = 20;
      }
    }

    if (score > 0) {
      scored.push({ tpl, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.tpl.name.localeCompare(b.tpl.name, 'en'));
  return scored.map((item) => item.tpl);
}
