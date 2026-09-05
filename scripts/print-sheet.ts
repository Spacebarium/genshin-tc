import { bennettSheet } from "@/engine/sheets/characters/bennett";

console.log("Attacks");
console.table(
  bennettSheet.attacks.map((attack) => ({ id: attack.id, name: attack.name, ele: attack.element })),
);

console.log("Effects");
console.table(bennettSheet.effects.map(({ id, name }) => ({ id, name })));
