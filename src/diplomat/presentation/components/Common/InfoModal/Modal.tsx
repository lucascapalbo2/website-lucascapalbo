import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

type Props = {
  showModal: boolean;
  title: string;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  children?: React.ReactNode;
};

export default function Modal({ showModal, title, Icon, children }: Props) {
  return (
    <Dialog open={showModal}>
      <DialogContent className="max-w-xl text-center">
        <DialogHeader className="sm:text-center">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-center py-2">
          <Icon width={280} height={210} />
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
