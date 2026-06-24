import { AuthShell } from "@/components/AuthShell";
import { MagicLinkLogin } from "@/components/MagicLinkLogin";

export default function StaffLoginPage() {
  return (
    <AuthShell variant="staff">
      <MagicLinkLogin
        roleFilter="staff"
        title="Staff dashboard"
        subtitle="One tap to update queues, labs, and live status."
      />
    </AuthShell>
  );
}
