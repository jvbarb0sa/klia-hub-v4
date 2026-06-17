import * as React from "react"
import { useMediaQuery } from "@/hooks/use-media-query"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { cn } from "@/lib/utils"

export function ResponsiveModal({ children, open, onOpenChange }: { children: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const isDesktop = useMediaQuery("(min-width: 768px)")

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {children}
      </Dialog>
    )
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      {children}
    </Drawer>
  )
}

export function ResponsiveModalTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
  const isDesktop = useMediaQuery("(min-width: 768px)")
  if (isDesktop) return <DialogTrigger {...props} />
  return <DrawerTrigger {...props} />
}

export function ResponsiveModalContent({ className, children, ...props }: React.ComponentProps<typeof DialogContent>) {
  const isDesktop = useMediaQuery("(min-width: 768px)")
  
  if (isDesktop) {
    return (
      <DialogContent className={className} {...props}>
        {children}
      </DialogContent>
    )
  }
  
  return (
    <DrawerContent className={cn("px-0", className)} {...props}>
      {children}
    </DrawerContent>
  )
}

export function ResponsiveModalHeader({ className, ...props }: React.ComponentProps<typeof DialogHeader>) {
  const isDesktop = useMediaQuery("(min-width: 768px)")
  if (isDesktop) return <DialogHeader className={className} {...props} />
  return <DrawerHeader className={cn("text-left", className)} {...props} />
}

export function ResponsiveModalTitle({ className, ...props }: React.ComponentProps<typeof DialogTitle>) {
  const isDesktop = useMediaQuery("(min-width: 768px)")
  if (isDesktop) return <DialogTitle className={className} {...props} />
  return <DrawerTitle className={className} {...props} />
}

export function ResponsiveModalDescription({ className, ...props }: React.ComponentProps<typeof DialogDescription>) {
  const isDesktop = useMediaQuery("(min-width: 768px)")
  if (isDesktop) return <DialogDescription className={className} {...props} />
  return <DrawerDescription className={className} {...props} />
}
