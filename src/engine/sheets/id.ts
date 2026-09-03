export function makeId<const K extends string>(key: K) {
  return <const I extends string>(id: I) => `${key}:${id}` as `${K}:${I}`;
}
