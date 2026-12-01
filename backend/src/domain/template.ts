/** Renders {{placeholders}}. Unknown keys are left empty; values are never evaluated. */
export function renderTemplate(body: string, vars: Record<string, string | undefined>): string {
  return body.replace(/\{\{\s*([a-zA-Z][a-zA-Z0-9]*)\s*\}\}/g, (_, k: string) => vars[k] ?? "");
}
