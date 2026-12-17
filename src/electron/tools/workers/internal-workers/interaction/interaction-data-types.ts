import { IInteractionBlock } from "../../../../types/blocks/internal-blocks/interaction/interaction.type";
import { EInteractionTypes } from "../../../../types/blocks/internal-blocks/interaction/interaction-types.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

/** Тип данных, которые блок отдаёт в пайплайн. */
export function getInteractionOutputDataType(
  block: IInteractionBlock,
): EDataTypes | null {
  switch (block.interactionType) {
    case EInteractionTypes.BUTTON:
      return block.buttonConfig?.payloadType ?? null;
    case EInteractionTypes.INPUT_TEXT:
      return EDataTypes.STRING;
    case EInteractionTypes.INPUT_NUMBER:
      return EDataTypes.NUMBER;
    case EInteractionTypes.TOGGLE_BUTTON:
      return EDataTypes.BOOLEAN;
    case EInteractionTypes.GROUP_SWITCH:
      return EDataTypes.STRING;
    case EInteractionTypes.COORDINATE_PLANE:
      return EDataTypes.ARRAY_NUMBERS;
    case EInteractionTypes.SLIDER:
      return EDataTypes.NUMBER;
    default:
      return null;
  }
}

/** Тип обратной связи; `null`, если виджет её не принимает. */
export function getInteractionInputDataType(
  block: IInteractionBlock,
): EDataTypes | null {
  switch (block.interactionType) {
    case EInteractionTypes.TOGGLE_BUTTON:
      return EDataTypes.BOOLEAN;
    case EInteractionTypes.GROUP_SWITCH:
      return EDataTypes.STRING;
    case EInteractionTypes.COORDINATE_PLANE:
      return EDataTypes.ARRAY_NUMBERS;
    case EInteractionTypes.SLIDER:
      return EDataTypes.NUMBER;
    default:
      return null;
  }
}
