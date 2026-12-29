"use client";

import { useState } from "react";
import { PenSquare } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { NewMessageDialog } from "@/components/community/NewMessageDialog";

export function NewMessageButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PenSquare size={14} />
        New message
      </Button>
      {open && <NewMessageDialog onClose={() => setOpen(false)} />}
    </>
  );
}
