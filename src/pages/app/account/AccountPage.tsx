import { PageHeader, Panel, Avatar } from "../../../components/ui";
import useAuth from "../../../hooks/useAuth";
import { ROLE_LABEL } from "../../../config/roles";
import ChangePasswordPanel from "./ChangePasswordPanel";
import IdentitySettingsSection from "../../../components/account/IdentitySettingsSection";
import RankShowcaseCard from "../../../components/ranks/RankShowcaseCard";

/**
 * Account page for every role (Settings → Change Password links here): profile summary,
 * Ranks & Badges (teachers; admins have no rank), username + ID + Quick PIN, and password.
 */
export default function AccountPage() {
  const { displayName, email, role, user, isSuperAdmin } = useAuth();
  return (
    <div className="page">
      <PageHeader eyebrow="Account" title="My profile" highlight="profile" />
      <Panel variant="binder">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar self name={displayName} email={email} src={user?.avatarUrl || user?.profilePicture} size={88} />
          <div>
            <h2 className="text-2xl font-semibold text-[var(--color-text)]">{displayName}</h2>
            <p className="text-sm text-[var(--color-muted)]">{email}</p>
            <span className="pill pill--green mt-2">{isSuperAdmin ? "Super Admin" : role ? ROLE_LABEL[role] : ""}</span>
          </div>
        </div>
      </Panel>
      {role === "teacher" && <RankShowcaseCard />}
      <IdentitySettingsSection />
      <ChangePasswordPanel />
    </div>
  );
}
