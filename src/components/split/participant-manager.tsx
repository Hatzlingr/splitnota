import { useId } from "react"
import { RotateCcw, UserPlus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Participant } from "@/lib/split-calculator"

type ParticipantManagerProps = {
  participantName: string
  participants: Participant[]
  duplicateHint?: string
  deletedParticipantName?: string | null
  onParticipantNameChange: (value: string) => void
  onAddParticipant: () => void
  onRemoveParticipant: (participantId: string) => void
  onUndoRemove?: () => void
}

export function ParticipantManager({
  participantName,
  participants,
  duplicateHint,
  deletedParticipantName,
  onParticipantNameChange,
  onAddParticipant,
  onRemoveParticipant,
  onUndoRemove,
}: ParticipantManagerProps) {
  const inputId = useId()

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={inputId}>Peserta patungan</Label>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {participants.length} orang
        </span>
      </div>

      <div className="flex gap-2">
        <Input
          id={inputId}
          value={participantName}
          onChange={(event) => onParticipantNameChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              onAddParticipant()
            }
          }}
          placeholder="Nama teman, mis. Andi"
        />

        <Button type="button" onClick={onAddParticipant}>
          <UserPlus className="size-4" strokeWidth={1.5} />
          Tambah
        </Button>
      </div>

      {duplicateHint && (
        <p className="text-xs text-destructive">{duplicateHint}</p>
      )}

      {deletedParticipantName && onUndoRemove && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-secondary/70 px-3 py-2 text-xs text-foreground">
          <span>{deletedParticipantName} dan daftar pesanannya dihapus</span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onUndoRemove}
          >
            <RotateCcw className="size-3.5" strokeWidth={1.5} />
            Urungkan
          </Button>
        </div>
      )}

      {participants.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {participants.map((participant) => (
            <div
              key={participant.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background py-1 pr-1.5 pl-3 text-sm text-foreground"
            >
              <span>{participant.name}</span>
              <button
                type="button"
                aria-label={`Hapus ${participant.name}`}
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                onClick={() => onRemoveParticipant(participant.id)}
              >
                <X className="size-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
