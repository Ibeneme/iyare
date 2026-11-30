import "./account.css";
import React, { useState } from "react";
import { AtSign } from "lucide-react";
import FeatureHint from "../common/FeatureHint";
import UsernameSettingsCard from "./UsernameSettingsCard";
import QuickPinCard from "./QuickPinCard";
import AvatarSettingsCard from "../avatar/AvatarSettingsCard";
import TeenModeCard from "./TeenModeCard";
import type { Identity } from "../../lib/identity";

/**
 * Avatar, username + school/user ID and Quick PIN controls, for every account type.
 * Used in Settings → Profile and on the account page.
 */
const IdentitySettingsSection: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [identity, setIdentity] = useState<Identity | null>(null);
  return (
    <div className={`space-y-4 ${className}`}>
      <FeatureHint id="username-and-pin" title="New: your @username and Quick PIN" icon={<AtSign className="w-4 h-4" />}>
        Pick a unique username, then turn on a 4-digit Quick PIN. You can sign in with your email, username or ID plus your
        password, or that PIN.
      </FeatureHint>
      <TeenModeCard />
      <AvatarSettingsCard />
      <UsernameSettingsCard onIdentity={setIdentity} />
      {/* Waits for the identity so both cards show the same, single request. */}
      {identity && <QuickPinCard identity={identity} />}
    </div>
  );
};

export default IdentitySettingsSection;
