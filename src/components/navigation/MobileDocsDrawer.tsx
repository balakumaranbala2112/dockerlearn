import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ChapterSidebar } from './ChapterSidebar';

interface MobileDocsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentLessonId?: string;
}

export function MobileDocsDrawer({
  open,
  onOpenChange,
  currentLessonId,
}: MobileDocsDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col bg-background shadow-2xl lg:hidden"
        >
          <div className="flex h-14 items-center justify-between bg-surface/75 px-4">
            <Dialog.Title className="text-sm font-semibold">
              Curriculum Navigation
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close curriculum drawer"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1">
            <ChapterSidebar
              currentLessonId={currentLessonId}
              onNavigate={() => onOpenChange(false)}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
