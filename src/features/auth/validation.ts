const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmail = (value: string) => EMAIL_RE.test(value.trim())

/** Regla indicada en el diseño: mínimo 8 caracteres, una mayúscula y un número. */
export const isValidPassword = (value: string) =>
  value.length >= 8 && /[A-Z]/.test(value) && /\d/.test(value)
