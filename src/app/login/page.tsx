import { AuthShell } from "@/components/AuthShell";
import { MagicLinkLogin } from "@/components/MagicLinkLogin";

export default function LoginHubPage() {
  return (
    <AuthShell>
      <MagicLinkLogin
        title="Staff portal"
        subtitle="Select your profile to enter — secure magic link, no password."
      />
    </AuthShell>
  );
}
