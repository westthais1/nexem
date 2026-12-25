/** Só aparece onde há teclado e mouse. */
export function KeyboardHint() {
  return (
    <p className="hidden text-xs text-muted-foreground lg:pointer-fine:block">
      Teclado: A a E escolhe, Enter confirma.
    </p>
  );
}
