import { Outlet } from "react-router-dom";
import { Navbar } from "@/components/institutional/Navbar";
import { Footer } from "@/components/institutional/Footer";

const InstitutionalLayout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default InstitutionalLayout;
