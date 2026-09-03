import { bennettSheet } from "@/engine/sheets/characters/bennett";

console.log("Attacks");
console.table(bennettSheet.attacks.map(({ id, name }) => ({ id, name })));

console.log("Effects");
console.table(bennettSheet.effects.map(({ id, name }) => ({ id, name })));
