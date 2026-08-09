type Entries<T> = {
  [K in keyof T]-?: [K, Exclude<T[K], undefined>];
}[keyof T];

export function typedEntries<T extends object>(object: T): Entries<T>[] {
  return Object.entries(object) as Entries<T>[];
}
