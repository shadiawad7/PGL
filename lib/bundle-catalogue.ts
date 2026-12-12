import { isTrainingBundle } from '@/lib/training-format'

export const defaultBundleTypes = [5, 10].map((total) => ({
  id: `bono-${total}`,
  name: `Bono de ${total} sesiones`,
  description: 'Confirma desde una sesión y reserva las demás cuando quieras, dentro del mismo bono.',
  durationMinutes: 60,
  capacity: 1,
  price: 0,
  active: true,
}))

export function adminTrainingCatalogue<T extends { id: string; name: string }>(trainings: T[]) {
  return [
    ...trainings.filter((training) => !isTrainingBundle(training)),
    ...defaultBundleTypes.map((fallback) => trainings.find((training) => training.id === fallback.id) || trainings.find((training) => isTrainingBundle(training) && new RegExp(`(?:^|\\D)${fallback.id.slice(5)}(?:\\D|$)`).test(training.name)) || fallback),
  ]
}
