import React, { useState, useEffect } from "react"
import { WifiOff } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"

export function NetworkIndicator() {
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    // Check initial state
    setIsOnline(navigator.onLine)

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="fixed top-0 left-0 right-0 z-[100] flex justify-center pointer-events-none"
        >
          <div className="bg-destructive/95 backdrop-blur-md text-destructive-foreground px-4 py-2 mt-2 rounded-full shadow-lg flex items-center gap-2 text-xs sm:text-sm font-medium border border-destructive-foreground/20">
            <WifiOff className="w-4 h-4" />
            <span>Sem Conexão. Verifique sua internet.</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
