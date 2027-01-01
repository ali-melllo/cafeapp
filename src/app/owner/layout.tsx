import LangSwitch from "@/components/LangSwitch";
import OwnerShell from "@/components/owner/OwnerShell";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <OwnerShell><div className="panel"><div className="mb-3 flex justify-end"><LangSwitch /></div>{children}</div></OwnerShell>;
}
