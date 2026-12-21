"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { notify, requestJson } from "@/lib/api/client";
import { readStaleValues } from "@/features/checkout/lib/read-autofilled-values";
import { LocationSelect } from "@/features/geo/components/location-select";
import { strings } from "@/lib/strings";
import {
  addressFormSchema, addressSchema, type Address, type AddressFormInput, type AddressFormValues,
} from "@/features/checkout/schemas";

const fields: { name: keyof AddressFormInput; label: string; dir?: "ltr"; area?: boolean; autoComplete: string }[] = [
  { name: "title", autoComplete: "off", label: strings.addressTitle },
  { name: "receiver_name", autoComplete: "name", label: strings.receiverName },
  { name: "receiver_mobile", autoComplete: "tel", label: strings.receiverMobile, dir: "ltr" },
  { name: "postal_code", autoComplete: "postal-code", label: strings.postalCode, dir: "ltr" },
  { name: "address_line", autoComplete: "street-address", label: strings.addressLine, area: true },
];

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none transition-smooth focus:border-primary";

interface AddressFormProps {
  onSaved: (address: Address) => void;
  /** Present when editing: the form is prefilled and saves with PATCH. */
  address?: Address;
}

const emptyValues = (): AddressFormInput => Object.fromEntries(fields.map((f) => [f.name, ""])) as AddressFormInput;

const valuesOf = (address: Address): AddressFormInput => ({
  title: address.title, receiver_name: address.receiver_name, receiver_mobile: address.receiver_mobile,
  province: String(address.province), city: String(address.city), postal_code: address.postal_code, address_line: address.address_line,
});

/** Address form for create and edit (RHF + zod); success/error text comes from the backend. */
export function AddressForm({ onSaved, address }: AddressFormProps) {
  const { register, handleSubmit, reset, control, setValue, getValues, formState } = useForm<AddressFormInput, unknown, AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: address ? valuesOf(address) : emptyValues(),
  });
  const submit = handleSubmit(async (values) => {
    const result = await requestJson({
      method: address ? "PATCH" : "POST",
      path: address ? `/accounts/addresses/${address.id}/` : "/accounts/addresses/",
      body: values,
      schema: addressSchema,
    });
    notify(result);
    if (result.ok) {
      if (!address) reset();
      onSaved(result.data);
    }
  });
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    for (const [name, value] of Object.entries(readStaleValues(event.currentTarget, getValues()))) {
      setValue(name as keyof AddressFormInput, value);
    }
    return submit(event);
  };
  const [province, city] = useWatch({ control, name: ["province", "city"] });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3 sm:grid-cols-2">
      <LocationSelect
        province={province}
        city={city}
        onChange={(value) => {
          setValue("province", value.province, { shouldValidate: formState.isSubmitted });
          setValue("city", value.city, { shouldValidate: formState.isSubmitted });
        }}
        provinceError={formState.errors.province?.message}
        cityError={formState.errors.city?.message}
      />
      {fields.map(({ name, label, dir, area, autoComplete }) => (
        <div key={name} className={area ? "sm:col-span-2" : undefined}>
          <label htmlFor={name} className="mb-1 block text-xs text-fg-muted">{label}</label>
          {area ? (
            <textarea id={name} rows={3} autoComplete={autoComplete} placeholder={strings.addressLinePlaceholder} {...register(name)} className={inputClass} />
          ) : (
            <input id={name} autoComplete={autoComplete} dir={dir} inputMode={dir ? "numeric" : undefined} {...register(name)} className={inputClass} />
          )}
          {area && <p className="mt-1 text-xs leading-6 text-fg-muted">{strings.addressLineHint}</p>}
          {formState.errors[name] && <p className="mt-1 text-xs text-danger">{formState.errors[name]?.message}</p>}
        </div>
      ))}
      <Button type="submit" disabled={formState.isSubmitting} className="sm:col-span-2">{strings.saveAddress}</Button>
    </form>
  );
}
