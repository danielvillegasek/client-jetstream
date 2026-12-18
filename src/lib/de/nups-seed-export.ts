import { compileInviteDocument } from "@/lib/de/compile-invite-document";
import { NUPS_TEMPLATES } from "@/lib/de/nups-templates";

export type NupsSeedRow = {
  name: string;
  description: string;
  html: string;
  css: string;
  document: unknown;
};

/** Compiled rows for the API template seed. */
export function nupsSeedRows(): NupsSeedRow[] {
  return NUPS_TEMPLATES.map((item) => {
    const compiled = compileInviteDocument(item.document);
    return {
      name: item.name,
      description: item.description,
      html: compiled.html,
      css: compiled.css,
      document: item.document,
    };
  });
}
