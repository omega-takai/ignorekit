import type { UiCategoryId } from './types';

export interface Preset {
  readonly id: string;
  readonly label: string;
  /** 補足説明（ボタンの title に表示） */
  readonly description: string;
  readonly templateIds: readonly string[];
  /** このカテゴリータブで表示する */
  readonly categories: readonly UiCategoryId[];
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'swift-app',
    label: 'Swift アプリ',
    description: 'Swift（Xcode・SPM・CocoaPods・Carthage・fastlane を含む）+ macOS',
    templateIds: ['language/swift', 'global/macos'],
    categories: ['popular', 'native'],
  },
  {
    id: 'web-node',
    label: 'Web アプリ（Node）',
    description: 'Node + macOS + VisualStudioCode',
    templateIds: ['language/node', 'global/macos', 'global/visualstudiocode'],
    categories: ['popular', 'web'],
  },
  {
    id: 'web-nextjs',
    label: 'Next.js アプリ',
    description: 'Nextjs + macOS + VisualStudioCode',
    templateIds: ['language/nextjs', 'global/macos', 'global/visualstudiocode'],
    categories: ['popular', 'web'],
  },
];

export function getPresetsForCategory(categoryId: UiCategoryId | null): readonly Preset[] {
  if (categoryId === null) return PRESETS;
  return PRESETS.filter((preset) => preset.categories.includes(categoryId));
}

export function isPresetFullySelected(selectedIds: readonly string[], preset: Preset): boolean {
  return preset.templateIds.every((id) => selectedIds.includes(id));
}

/**
 * プリセットを切り替える。全て選択済みなら該当 ID を解除、足りなければ不足分を末尾に追加する。
 */
export function togglePresetSelection(selectedIds: readonly string[], preset: Preset): string[] {
  if (isPresetFullySelected(selectedIds, preset)) {
    return selectedIds.filter((id) => !preset.templateIds.includes(id));
  }
  const missing = preset.templateIds.filter((id) => !selectedIds.includes(id));
  return [...selectedIds, ...missing];
}
