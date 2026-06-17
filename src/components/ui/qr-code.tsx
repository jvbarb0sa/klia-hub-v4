import * as React from "react"
import QRCode from "react-qr-code"
import { cn } from "@/lib/utils"

interface QRCodeProps extends React.ComponentPropsWithoutRef<"div"> {
  value: string
  size?: number
  fgColor?: string
  bgColor?: string
  level?: "L" | "M" | "Q" | "H"
  caption?: string
}

const QRCodeBlock = React.forwardRef<HTMLDivElement, QRCodeProps>(
  (
    {
      className,
      value,
      size = 256,
      fgColor = "#000000",
      bgColor = "#ffffff",
      level = "Q",
      caption,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col items-center justify-center space-y-4",
          className
        )}
        {...props}
      >
        <div className="bg-white p-4 rounded-2xl border border-border/40 flex items-center justify-center relative overflow-hidden group">
          {/* subtle glow effect behind */}
          <div className="absolute inset-0 bg-primary/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full scale-150" />
          
          <div className="relative z-10 bg-white p-2 rounded-xl">
            <QRCode
              value={value}
              size={size}
              fgColor={fgColor}
              bgColor={bgColor}
              level={level}
              style={{ height: "auto", maxWidth: "100%", width: "100%" }}
            />
          </div>
        </div>
        
        {caption && (
          <p className="text-sm text-muted-foreground font-medium tracking-tight text-center max-w-[250px]">
            {caption}
          </p>
        )}
      </div>
    )
  }
)
QRCodeBlock.displayName = "QRCodeBlock"

export { QRCodeBlock }
