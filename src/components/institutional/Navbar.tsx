import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Hexagon } from "lucide-react";

export function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-b border-border z-50 flex items-center justify-between px-6">
      <Link to="/" className="flex items-center gap-2 text-foreground hover:opacity-80 transition-opacity">
        <Hexagon className="h-6 w-6 text-primary" />
        <span className="font-bold text-lg tracking-tight">KLIA HUB</span>
      </Link>
      <nav className="flex items-center gap-4">
        <Link to="/login">
          <button className="text-sm font-medium hover:text-primary transition-colors text-muted-foreground">
            Acesso ao Sistema
          </button>
        </Link>
      </nav>
    </header>
  );
}
