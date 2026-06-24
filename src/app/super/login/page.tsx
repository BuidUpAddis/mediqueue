import { AuthShell } from "@/components/AuthShell";
import { MagicLinkLogin } from "@/components/MagicLinkLogin";

export default function SuperLoginPage() {
  return (
    <AuthShell variant="super">
      <MagicLinkLogin
        roleFilter="super"
        title="Super admin"
        subtitle="Platform-wide control for the MediQueue team."
      />
    </AuthShell>
  );
}
