/** "Luna", "Luna y Nube", "Luna, Nube y Coco". */
export const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
