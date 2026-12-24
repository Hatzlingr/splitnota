import {
  getTotalAssignedQuantity,
  type AssignmentMap,
  type Participant,
} from "@/lib/split-calculator"
import type { ReceiptItem } from "@/types/receipt"
import { ItemAssignmentCard } from "./item-assignment-card"

type ItemAssignmentListProps = {
  items: ReceiptItem[]
  participants: Participant[]
  assignments: AssignmentMap
  onSetItemAssignments: (
    itemIndex: number,
    nextAssignments: Record<string, number>
  ) => void
  onUpdateAssignmentQuantity: (
    itemIndex: number,
    participantId: string,
    value: string
  ) => void
}

export function ItemAssignmentList({
  items,
  participants,
  assignments,
  onSetItemAssignments,
  onUpdateAssignmentQuantity,
}: ItemAssignmentListProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-base font-medium text-foreground">
          Bagi item ke peserta
        </h3>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {items.length} item
        </span>
      </div>

      <div className="space-y-3">
        {items.map((item, itemIndex) => (
          <ItemAssignmentCard
            key={`${itemIndex}-${item.name}`}
            item={item}
            itemIndex={itemIndex}
            participants={participants}
            itemAssignments={assignments[itemIndex]}
            assignedQuantity={getTotalAssignedQuantity(assignments, itemIndex)}
            onSetItemAssignments={onSetItemAssignments}
            onUpdateAssignmentQuantity={onUpdateAssignmentQuantity}
          />
        ))}
      </div>
    </div>
  )
}
