// The current catalogue has no separate category column. Recognise package
// names/IDs so they cannot be selected as the training inside another package.
export function isTrainingBundle(training: { id: string; name?: string }): boolean {
  return [training.id, training.name || ''].some((value) =>
    /(?:^|[^a-z])(?:bonos?|packs?|bundles?)(?=$|[^a-z])/i.test(value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')),
  )
}
