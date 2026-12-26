"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button, Modal, Textarea } from "@/design-system";
import { useOpenDispute } from "@/shared/disputes/hooks";
import { tr } from "@/shared/i18n";

/** A creator's case against a rejection; it opens a dispute with Zeyoo support. */
export function AppealModal({
  submissionId,
  onClose,
}: {
  submissionId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const dispute = useOpenDispute();
  const [reason, setReason] = useState("");
  return (
    <Modal open onClose={onClose} title={tr("Appeal this decision")}>
      <p className="text-sm text-text-muted">
        {tr(
          "Explain why this submission met the brief. Zeyoo support reviews it and replies in the dispute thread. If it is upheld, your submission is approved.",
        )}
      </p>
      <Textarea
        placeholder={tr("Your appeal")}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      {dispute.error ? <p className="text-xs text-danger">{dispute.error.message}</p> : null}
      <Button
        disabled={reason.trim().length < 3 || dispute.isPending}
        loading={dispute.isPending}
        onClick={() =>
          dispute.mutate(
            { subjectType: "submission", subjectId: submissionId, reason: reason.trim() },
            { onSuccess: (created) => router.replace(`/disputes/${created.id}`) },
          )
        }
      >
        {tr("Submit appeal")}
      </Button>
    </Modal>
  );
}
