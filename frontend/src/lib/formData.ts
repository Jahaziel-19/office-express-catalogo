/** Convierte un objeto en FormData (omite null/undefined) para envíos multipart. */
export function toFormData(
  entries: Record<string, string | number | boolean | File | null | undefined>,
): FormData {
  const formData = new FormData()
  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined || value === null) continue
    formData.append(key, value instanceof File ? value : String(value))
  }
  return formData
}
