import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterStatComponent } from "@/engine/types/core";

export type CharacterPropertyTarget =
  | {
      type: "stat";
      stat: CharacterStatComponent;
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
    };
