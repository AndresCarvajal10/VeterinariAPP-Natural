import styles from './PetAvatar.module.css'

interface PetAvatarProps {
  name: string
  size?: number
  /** Si existe, se muestra la foto de la mascota; si no, su inicial. */
  photoUrl?: string
}

/** Las fotos del diseño aún no están exportadas; mientras tanto se muestra la inicial. */
export function PetAvatar({ name, size = 48, photoUrl }: PetAvatarProps) {
  return (
    <span
      className={styles.avatar}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {photoUrl ? <img src={photoUrl} alt="" /> : name.charAt(0)}
    </span>
  )
}
