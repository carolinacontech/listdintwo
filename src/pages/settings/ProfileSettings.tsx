import React, { useState } from 'react';
import { User, Mail, Building2, Camera, LogOut, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';

export function ProfileSettings() {
  const { user, organizer, updateOrganizer, signOut } = useAuth();
  const [fullName, setFullName] = useState(organizer?.full_name || '');
  const [organization, setOrganization] = useState(organizer?.organization || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);

    await updateOrganizer({
      full_name: fullName,
      organization: organization || null,
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif text-brand-cream">Profile Settings</h1>
          <p className="text-brand-cream/60 mt-1">Manage your account details</p>
        </div>
        <Button variant="ghost" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>

      <Card className="p-8">
        <div className="flex items-start gap-8 mb-8">
          <div className="relative">
            {organizer?.avatar_url ? (
              <img
                src={organizer.avatar_url}
                alt={organizer.full_name}
                className="w-24 h-24 rounded-full object-cover border-2 border-brand-gold/30"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-brand-dark-lighter border-2 border-brand-gold/30 flex items-center justify-center">
                <User className="w-10 h-10 text-brand-gold" />
              </div>
            )}
            <button className="absolute bottom-0 right-0 w-8 h-8 bg-brand-gold rounded-full flex items-center justify-center hover:bg-brand-gold-light transition-colors">
              <Camera className="w-4 h-4 text-brand-dark" />
            </button>
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-serif text-brand-cream">{organizer?.full_name}</h2>
            <p className="text-brand-cream/60 text-sm flex items-center gap-2 mt-1">
              <Mail className="w-4 h-4" />
              {user?.email}
            </p>
            {organizer?.organization && (
              <p className="text-brand-cream/60 text-sm flex items-center gap-2 mt-1">
                <Building2 className="w-4 h-4" />
                {organizer.organization}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />

            <Input
              label="Email"
              value={user?.email || ''}
              disabled
              placeholder="your@email.com"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Organization"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Company or organization name"
              icon={<Building2 className="w-5 h-5" />}
            />
          </div>

          <div className="flex justify-end gap-4">
            {saved && (
              <span className="text-green-400 text-sm flex items-center">
                Changes saved successfully
              </span>
            )}
            <Button onClick={handleSave} loading={saving}>
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
