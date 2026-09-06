import { kamisatoAyakaSheet } from "@/engine/sheets/characters/kamisatoAyaka";

console.log("Attacks");
console.table(
  kamisatoAyakaSheet.attacks.map((attack) => ({
    id: attack.id,
    name: attack.name,
    ele: attack.element,
  })),
);

console.log("Effects");
console.table(kamisatoAyakaSheet.effects.map(({ id, name }) => ({ id, name })));
