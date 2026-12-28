export type CopyOutcome =
  | { readonly ok: true; readonly method: 'clipboard-api' }
  | { readonly ok: false; readonly method: 'manual-select'; readonly message: string };

export async function copyTextWithFallback(
  text: string,
  fallbackElement?: HTMLElement | null,
): Promise<CopyOutcome> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'clipboard-api' };
    } catch {
      // 権限拒否時などは手動選択フォールバックへ進む
    }
  }

  if (typeof document !== 'undefined' && fallbackElement && typeof window !== 'undefined') {
    try {
      const range = document.createRange();
      range.selectNodeContents(fallbackElement);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    } catch {
      // 選択エラーは無視する
    }
  }

  return {
    ok: false,
    method: 'manual-select',
    message:
      '自動コピーできない環境のためテキストを選択しました。Ctrl+C / Cmd+C でコピーしてください。',
  };
}
