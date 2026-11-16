const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmail = (value: string) => EMAIL_RE.test(value.trim())

/**
 * Regla indicada en el diseño: mínimo 8 caracteres, una mayúscula y un número.
 * Máximo 72: límite de BCrypt que también valida el backend.
 */
export const isValidPassword = (value: string) =>
  value.length >= 8 && value.length <= 72 && /[A-Z]/.test(value) && /\d/.test(value)

/** El correo se usa como username, que en el backend admite como máximo 50 caracteres. */
export const MAX_EMAIL_LENGTH = 50
