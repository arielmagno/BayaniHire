/**
 * EditProfileModal — worker vs hirer fields, Php daily rate, map preview, tag inputs.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Loader, MapPin, Save, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { updateUserProfile } from '../../lib/userAPI';
import { UserProfile } from '../../types/matching';
import { useErrorToast, useSuccessToast } from '../ui';
import { LocationMapPreview } from '../ui/LocationMapPreview';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onSave: (updatedUser: Partial<UserProfile>) => void;
}

type ProfileEditTab = 'worker' | 'employer';

type SectionKey = 'intro' | 'location' | 'rate' | 'skills' | 'contact';

function EditCollapsibleSection(props: {
  sectionKey: SectionKey;
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const { sectionKey, title, summary, open, onToggle, children } = props;
  return (
    <div className="rounded-2xl border border-line bg-bg/40 overflow-hidden">
      <button
        type="button"
        id={`edit-section-${sectionKey}`}
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-d5/50"
        aria-expanded={open}
      >
        <div className="min-w-0 flex-1">
          <h3 className="font-brand font-semibold text-lg text-i0">{title}</h3>
          {summary ? (
            <p className="mt-1 font-body text-sm leading-relaxed text-i2">{summary}</p>
          ) : null}
        </div>
        <ChevronDown
          className={`mt-1 h-5 w-5 shrink-0 text-d60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-4 border-t border-line/80 px-4 pb-4 pt-3 bg-white/50">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
}) => {
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const onlyWorker =
    user.accountType === 'freelancer' && user.type !== 'both';
  const onlyEmployer = user.accountType === 'hiring-manager' && user.type !== 'both';
  const dual = user.type === 'both';

  const [profileType, setProfileType] = useState<ProfileEditTab>(() =>
    onlyEmployer ? 'employer' : 'worker',
  );

  const [formData, setFormData] = useState({
    name: user.name || '',
    bio: user.bio || '',
    tagline: user.tagline || '',
    yearsOfExperience: user.yearsOfExperience || 0,
    dailyRate: user.dailyRate || user.hourlyRate || 0,
    skills: [...(user.skills || [])],
    languages: [...(user.languages || [])],
    serviceAreas: [...(user.serviceAreas || [])],
    phone: user.phone || '',
    preferredPaymentMethod: (user.preferredPaymentMethod || 'gcash') as
      | 'gcash'
      | 'cash'
      | 'bank'
      | 'maya',
    contactAddress: user.contactAddress || '',
    locationCity: user.location?.city || '',
    mapLat: user.location?.lat ?? 10.3157,
    mapLng: user.location?.lng ?? 123.8854,
  });

  const [sectionOpen, setSectionOpen] = useState<Record<SectionKey, boolean>>({
    intro: true,
    location: false,
    rate: false,
    skills: false,
    contact: false,
  });

  const [areaInput, setAreaInput] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [langInput, setLangInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [locationSuggestions, setLocationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [locationSuggestBusy, setLocationSuggestBusy] = useState(false);
  const [locationFieldFocused, setLocationFieldFocused] = useState(false);
  const [reverseGeocodeBusy, setReverseGeocodeBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setProfileType(onlyEmployer ? 'employer' : 'worker');
    setFormData({
      name: user.name || '',
      bio: user.bio || '',
      tagline: user.tagline || '',
      yearsOfExperience: user.yearsOfExperience || 0,
      dailyRate: user.dailyRate || user.hourlyRate || 0,
      skills: [...(user.skills || [])],
      languages: [...(user.languages || [])],
      serviceAreas: [...(user.serviceAreas || [])],
      phone: user.phone || '',
      preferredPaymentMethod: (user.preferredPaymentMethod || 'gcash') as
        | 'gcash'
        | 'cash'
        | 'bank'
        | 'maya',
      contactAddress: user.contactAddress || '',
      locationCity: user.location?.city || '',
      mapLat: user.location?.lat ?? 10.3157,
      mapLng: user.location?.lng ?? 123.8854,
    });
    setAreaInput('');
    setSkillInput('');
    setLangInput('');
    setLocationSuggestions([]);
    setLocationFieldFocused(false);
    setSectionOpen({
      intro: true,
      location: false,
      rate: false,
      skills: false,
      contact: false,
    });
  }, [isOpen, user, onlyEmployer]);

  useEffect(() => {
    const q = formData.locationCity.trim();
    if (!locationFieldFocused || q.length < 2) {
      setLocationSuggestions([]);
      return;
    }

    const id = window.setTimeout(async () => {
      setLocationSuggestBusy(true);
      try {
        const rows = await searchPhilippinePlaces(q);
        setLocationSuggestions(rows);
      } catch {
        setLocationSuggestions([]);
      } finally {
        setLocationSuggestBusy(false);
      }
    }, 320);

    return () => window.clearTimeout(id);
  }, [formData.locationCity, locationFieldFocused]);

  const handleChange = useCallback(<K extends keyof typeof formData>(field: K, value: (typeof formData)[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const applyPlaceSuggestion = (s: PlaceSuggestion) => {
    setFormData((prev) => ({
      ...prev,
      locationCity: s.label,
      mapLat: s.lat,
      mapLng: s.lng,
    }));
    setLocationSuggestions([]);
    setLocationFieldFocused(false);
  };

  const handleMapPositionChange = async (lat: number, lng: number) => {
    setFormData((prev) => ({ ...prev, mapLat: lat, mapLng: lng }));
    setLocationSuggestions([]);
    setReverseGeocodeBusy(true);
    try {
      const label = await reverseGeocodePhilippines(lat, lng);
      if (label) {
        setFormData((prev) => ({ ...prev, mapLat: lat, mapLng: lng, locationCity: label }));
      }
    } catch {
      /* non-fatal */
    } finally {
      setReverseGeocodeBusy(false);
    }
  };

  const toggleSection = (key: SectionKey) => {
    setSectionOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const location = {
        lat: formData.mapLat,
        lng: formData.mapLng,
        city: formData.locationCity.trim() || undefined,
        address: formData.locationCity.trim() || user.location?.address,
      };

      let payload: Partial<UserProfile> = {
        name: formData.name,
        bio: formData.bio,
        tagline: formData.tagline.trim() || undefined,
        location,
      };

      if (profileType === 'worker') {
        payload = {
          ...payload,
          yearsOfExperience: formData.yearsOfExperience,
          dailyRate: formData.dailyRate > 0 ? formData.dailyRate : undefined,
          skills: formData.skills,
          languages: formData.languages,
          serviceAreas: formData.serviceAreas,
        };
      } else {
        payload = {
          ...payload,
          phone: formData.phone.trim() || undefined,
          preferredPaymentMethod: formData.preferredPaymentMethod,
          contactAddress: formData.contactAddress.trim() || undefined,
        };
      }

      await updateUserProfile(user.id, payload);
      successToast('Na-save ang profile', 'Ini-sync na sa iyong profile screen.');
      onSave(payload);
      onClose();
    } catch (error) {
      console.error('Error updating profile:', error);
      errorToast('Hindi na-save', 'Subukan ulit.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const addTag = (list: string[], value: string, field: 'serviceAreas' | 'skills' | 'languages') => {
    const t = value.trim();
    if (!t || list.includes(t)) return;
    handleChange(field, [...list, t]);
  };

  const removeTag = (list: string[], item: string, field: 'serviceAreas' | 'skills' | 'languages') => {
    handleChange(
      field,
      list.filter((x) => x !== item),
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-50"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl bg-white rounded-2xl shadow-2xl z-50 max-h-[85vh] overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h2 className="font-brand text-2xl font-bold text-i0">I-edit ang profile</h2>
              <button type="button" onClick={onClose} className="p-2 hover:bg-bg rounded-full transition-colors">
                <X className="w-5 h-5 text-i2" />
              </button>
            </div>

            {dual ? (
              <div className="px-6 pt-4 pb-2">
                <label className="block text-base font-body font-semibold text-i0 mb-3">
                  Aling profile?
                </label>
                <div className="flex gap-2 p-1 bg-bg border border-line rounded-xl">
                  <button
                    type="button"
                    onClick={() => setProfileType('worker')}
                    className={`flex-1 py-3 rounded-lg font-body font-semibold text-base transition-all ${
                      profileType === 'worker' ? 'bg-white text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
                    }`}
                  >
                    Manggagawa
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileType('employer')}
                    className={`flex-1 py-3 rounded-lg font-body font-semibold text-base transition-all ${
                      profileType === 'employer' ? 'bg-white text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
                    }`}
                  >
                    Nag-hahanap
                  </button>
                </div>
              </div>
            ) : null}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <EditCollapsibleSection
                sectionKey="intro"
                title="Pangalan at intro"
                summary="Lumilitaw sa taas ng profile: pangalan, linya, at About."
                open={sectionOpen.intro}
                onToggle={() => toggleSection('intro')}
              >
                <div>
                  <label className="block text-base font-body font-semibold text-i0 mb-2">Pangalan</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base text-i0 focus:ring-2 focus:ring-d60 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-base font-body font-semibold text-i0 mb-2">
                    Tagline (opsyonal)
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => handleChange('tagline', e.target.value)}
                    className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base text-i0 focus:ring-2 focus:ring-d60 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-base font-body font-semibold text-i0 mb-2">Bio (About)</label>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => handleChange('bio', e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base text-i0 focus:ring-2 focus:ring-d60 focus:border-transparent resize-none"
                  />
                </div>
              </EditCollapsibleSection>

              {!(dual && profileType === 'employer') ? (
                <EditCollapsibleSection
                  sectionKey="location"
                  title="Lokasyon sa profile"
                  summary="Maghanap ayon sa text o ilipat ang pin sa mapa (awtomatikong pinupunan ang lugar)."
                  open={sectionOpen.location}
                  onToggle={() => toggleSection('location')}
                >
                  <div className="relative">
                    <label className="flex items-center gap-2 font-body font-semibold text-i0 mb-2 text-base">
                      <MapPin className="h-4 w-4 text-d60" aria-hidden />
                      Lungsod / lugar
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={formData.locationCity}
                      onChange={(e) => handleChange('locationCity', e.target.value)}
                      onFocus={() => setLocationFieldFocused(true)}
                      onBlur={() => window.setTimeout(() => setLocationFieldFocused(false), 180)}
                      className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base text-i0 focus:ring-2 focus:ring-d60 focus:border-transparent"
                      placeholder="Hal. Cebu City — may mungkahi habang nagta-type"
                    />
                    {(locationSuggestBusy || locationSuggestions.length > 0) &&
                      locationFieldFocused && (
                        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-auto rounded-xl border border-line bg-white shadow-lg">
                          {locationSuggestBusy ? (
                            <div className="flex items-center gap-2 px-3 py-2.5 font-body text-sm text-i2">
                              <Loader className="h-4 w-4 animate-spin text-d60" />
                              Hinahanap…
                            </div>
                          ) : (
                            <ul className="py-1">
                              {locationSuggestions.map((s) => (
                                <li key={`${s.lat},${s.lng}-${s.label}`}>
                                  <button
                                    type="button"
                                    className="w-full px-3 py-2.5 text-left font-body text-sm text-i0 hover:bg-d5"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => applyPlaceSuggestion(s)}
                                  >
                                    {s.label}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                  </div>

                  <div className="relative">
                    {reverseGeocodeBusy ? (
                      <div className="mb-2 flex items-center gap-2 font-body text-sm text-i2">
                        <Loader className="h-4 w-4 animate-spin text-d60" />
                        Kinukuha ang pangalan ng lugar mula sa pin…
                      </div>
                    ) : null}
                    <LocationMapPreview
                      lat={formData.mapLat}
                      lng={formData.mapLng}
                      height={220}
                      onPositionChange={(lat, lng) => void handleMapPositionChange(lat, lng)}
                    />
                  </div>
                </EditCollapsibleSection>
              ) : null}

              {profileType === 'worker' && !onlyEmployer ? (
                <>
                  <EditCollapsibleSection
                    sectionKey="rate"
                    title="Rate at karanasan"
                    summary="Makikita sa profile ang araw-araw na bayad at karanasan."
                    open={sectionOpen.rate}
                    onToggle={() => toggleSection('rate')}
                  >
                    <div>
                      <label className="block text-base font-body font-semibold text-i0 mb-2">
                        Araw-araw (Php)
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="font-body font-bold text-d60 text-base">Php</span>
                        <input
                          type="number"
                          value={formData.dailyRate || ''}
                          onChange={(e) => handleChange('dailyRate', parseInt(e.target.value, 10) || 0)}
                          className="flex-1 px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                          min={0}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-base font-body font-semibold text-i0 mb-2">
                        Taón ng karanasan
                      </label>
                      <input
                        type="number"
                        value={formData.yearsOfExperience}
                        onChange={(e) =>
                          handleChange('yearsOfExperience', parseInt(e.target.value, 10) || 0)
                        }
                        className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                        min={0}
                      />
                    </div>
                  </EditCollapsibleSection>

                  <EditCollapsibleSection
                    sectionKey="skills"
                    title="Skills at sakop"
                    summary="Skills, saklaw ng lugar, at wika — listahan sa profile."
                    open={sectionOpen.skills}
                    onToggle={() => toggleSection('skills')}
                  >
                    <div>
                      <label className="block text-base font-body font-semibold text-i0 mb-2">
                        Skills — Enter kada isa
                      </label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {formData.skills.map((s) => (
                          <span
                            key={s}
                            className="px-3 py-1.5 bg-d60 text-white rounded-full text-sm font-body flex items-center gap-1"
                          >
                            {s}
                            <button type="button" onClick={() => removeTag(formData.skills, s, 'skills')}>
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(formData.skills, skillInput, 'skills');
                            setSkillInput('');
                          }
                        }}
                        className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                        placeholder="I-type at Enter"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-body font-semibold text-i0 mb-2">
                        Service areas — Enter kada lugar
                      </label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {formData.serviceAreas.map((s) => (
                          <span
                            key={s}
                            className="px-3 py-1.5 bg-d10 text-d70 border border-d30 rounded-full text-sm font-body flex items-center gap-1"
                          >
                            {s}
                            <button
                              type="button"
                              onClick={() => removeTag(formData.serviceAreas, s, 'serviceAreas')}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={areaInput}
                        onChange={(e) => setAreaInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(formData.serviceAreas, areaInput, 'serviceAreas');
                            setAreaInput('');
                          }
                        }}
                        className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                        placeholder="Hal. Talisay"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-body font-semibold text-i0 mb-2">
                        Languages — Enter kada wika
                      </label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {formData.languages.map((s) => (
                          <span
                            key={s}
                            className="px-3 py-1.5 bg-bg border border-line rounded-full text-sm font-body flex items-center gap-1"
                          >
                            {s}
                            <button
                              type="button"
                              onClick={() => removeTag(formData.languages, s, 'languages')}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={langInput}
                        onChange={(e) => setLangInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(formData.languages, langInput, 'languages');
                            setLangInput('');
                          }
                        }}
                        className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                      />
                    </div>
                  </EditCollapsibleSection>
                </>
              ) : null}

              {profileType === 'employer' && !onlyWorker ? (
                <EditCollapsibleSection
                  sectionKey="contact"
                  title="Kontak (employer)"
                  summary="Para maabot ka ng mga worker pagkatapos mag-post ng trabaho."
                  open={sectionOpen.contact}
                  onToggle={() => toggleSection('contact')}
                >
                  <div>
                    <label className="block text-base font-body font-semibold text-i0 mb-2">
                      Mobile
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleChange('phone', e.target.value)}
                      className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-base font-body font-semibold text-i0 mb-2">
                      Gustong bayad
                    </label>
                    <select
                      value={formData.preferredPaymentMethod}
                      onChange={(e) =>
                        handleChange(
                          'preferredPaymentMethod',
                          e.target.value as (typeof formData)['preferredPaymentMethod'],
                        )
                      }
                      className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                    >
                      <option value="gcash">GCash</option>
                      <option value="cash">Cash</option>
                      <option value="bank">Bank transfer</option>
                      <option value="maya">Maya</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-base font-body font-semibold text-i0 mb-2">
                      Meet-up / lugar (opsyonal)
                    </label>
                    <input
                      type="text"
                      value={formData.contactAddress}
                      onChange={(e) => handleChange('contactAddress', e.target.value)}
                      className="w-full px-4 py-3.5 border-2 border-line rounded-xl font-body text-base focus:ring-2 focus:ring-d60 focus:border-transparent"
                    />
                  </div>
                </EditCollapsibleSection>
              ) : null}
            </div>

            <div className="flex gap-3 px-6 py-4 border-t border-line bg-bg">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 bg-white border-2 border-line text-i0 font-body font-semibold text-base rounded-xl hover:bg-d5 transition-colors"
                disabled={isSaving}
              >
                Kanselahin
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving}
                className="flex-1 py-3 px-4 bg-d60 text-white font-body font-bold text-base rounded-xl hover:bg-d70 transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Sine-save...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    I-save
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
