"use client";

import { useEffect, useState } from "react";

import { Select } from "@/components/ui/select";
import { strings } from "@/lib/strings";
import { fetchCities, fetchProvinces, type City, type Province } from "@/features/geo/api";

interface LocationSelectProps {
  /** Selected province / city ids as strings ("" = none). */
  province: string;
  city: string;
  onChange: (value: { province: string; city: string }) => void;
  provinceError?: string;
  cityError?: string;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-fg-muted">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

/** Cascading province -> city selects backed by the official divisions API. */
export function LocationSelect({ province, city, onChange, provinceError, cityError }: LocationSelectProps) {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [loaded, setLoaded] = useState<{ province: string; cities: City[] } | null>(null);
  const cities = loaded && loaded.province === province ? loaded.cities : [];

  useEffect(() => {
    let active = true;
    void fetchProvinces().then((result) => active && result.ok && setProvinces(result.data));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!province) return;
    let active = true;
    void fetchCities(province).then((result) => active && result.ok && setLoaded({ province, cities: result.data }));
    return () => {
      active = false;
    };
  }, [province]);

  return (
    <>
      <Field id="province" label={strings.province} error={provinceError}>
        <Select id="province" label={strings.province} placeholder={strings.selectProvince} value={province} onChange={(next) => onChange({ province: next, city: "" })} options={provinces.map((item) => ({ value: String(item.id), label: item.name }))} invalid={Boolean(provinceError)} />
      </Field>
      <Field id="city" label={strings.city} error={cityError}>
        <Select id="city" label={strings.city} placeholder={strings.selectCity} value={city} disabled={!province} onChange={(next) => onChange({ province, city: next })} options={cities.map((item) => ({ value: String(item.id), label: item.name }))} invalid={Boolean(cityError)} />
      </Field>
    </>
  );
}
