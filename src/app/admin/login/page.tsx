import { AuthShell } from "@/components/AuthShell";
import { MagicLinkLogin } from "@/components/MagicLinkLogin";

export default function AdminLoginPage() {
  return (
    <AuthShell variant="admin">
      <MagicLinkLogin
        roleFilter="admin"
        title="Facility admin"
        subtitle="Manage staff, analytics, and patient feedback."
      />
    </AuthShell>
  );
}
