import { cn } from "@/lib/utils";
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  VisuallyHidden,
} from "../ui/dialog";

export const DIALOG_LOCK_CHANGE_EVENT = "mu:dialog-lock-change";

let activeScrollLockCount = 0;

function notifyDialogLockChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ openCount: number }>(DIALOG_LOCK_CHANGE_EVENT, {
      detail: { openCount: activeScrollLockCount },
    }),
  );
}

function RootDialog({
  open,
  setOpen,
  children,
  className,
  ariaLabel,
  ariaDescription,
  hideCloseButton = false,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
  ariaDescription?: string;
  hideCloseButton?: boolean;
}) {
  React.useEffect(() => {
    if (!open) return;

    if (activeScrollLockCount === 0) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }
    activeScrollLockCount += 1;
    notifyDialogLockChange();

    return () => {
      activeScrollLockCount = Math.max(0, activeScrollLockCount - 1);
      if (activeScrollLockCount === 0) {
        document.body.style.overflow = "";
        document.documentElement.style.overflow = "";
      }
      notifyDialogLockChange();
    };
  }, [open]);

  return (
    <div>
      <Dialog open={open} onOpenChange={setOpen} aria-label={ariaLabel}>
        <DialogContent
          hideCloseButton={hideCloseButton}
          className={cn(
            "p-0 sm:max-w-2xl w-full max-h-[90vh] overflow-hidden overscroll-contain [overscroll-behavior:contain] scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
            className,
          )}
        >
          <VisuallyHidden>
            <DialogTitle>{ariaLabel || "Dialog"}</DialogTitle>
            <DialogDescription>
              {ariaDescription || "Dialog content"}
            </DialogDescription>
          </VisuallyHidden>
          {children}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default RootDialog;
