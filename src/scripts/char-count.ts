// "N characters left" under every <textarea data-count maxlength> (guest page: dedication, feedback comment).
// The output is the sibling [data-count-out] with data-template="… {n} …". Imported by several components:
// the bundler runs it once.
document.querySelectorAll<HTMLTextAreaElement>('textarea[data-count]').forEach((ta) => {
  const out = ta.parentElement?.querySelector<HTMLElement>('[data-count-out]');
  if (!out) return;
  const update = () => (out.textContent = out.dataset.template!.replace('{n}', String(ta.maxLength - ta.value.length)));
  ta.addEventListener('input', update);
  ta.form?.addEventListener('reset', () => setTimeout(update));
});
