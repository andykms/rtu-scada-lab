import { IGraphSource } from "../../../../types/blocks/internal-blocks/graphs/data-types/graph-configs/graphs.source.type";
import { IGraphBlock } from "../../../../types/blocks/internal-blocks/graphs/graphs.type";
import { EGraphType } from "../../../../types/blocks/internal-blocks/graphs/graph-type";

export function getGraphSources(graphBlock: IGraphBlock): IGraphSource[] {
  switch (graphBlock.graphType) {
    case EGraphType.LINE:
      return graphBlock.lineConfig?.sources ?? [];
    case EGraphType.BAR:
      return graphBlock.barConfig?.columns ?? [];
    case EGraphType.GROUPED_BAR:
      return graphBlock.groupedBarConfig?.sources ?? [];
    case EGraphType.HISTOGRAM:
      return graphBlock.histogramConfig?.sources ?? [];
    default:
      return [];
  }
}
