import { expect, it } from "vitest";

import { shippingChoice, shippingChoices, shippingFields } from "./shipping-choice";

it("offers freight modes once per freight method and reads the fields back", () => {
  const choices = shippingChoices([{ value: "4", label: "باربری تهران" }, { value: "7", label: "باربری غرب" }]);
  expect(choices.map((choice) => choice.value)).toEqual(["default", "tipax", "freight_tipax:4", "freight_tipax:7", "special:4", "special:7"]);
  expect(shippingFields("special:7")).toEqual({ shipping_mode: "special", special_shipping_provider: 7 });
  expect(shippingFields("tipax")).toEqual({ shipping_mode: "tipax", special_shipping_provider: null });
  expect(shippingChoice("special", "4")).toBe("special:4");
  expect(shippingChoice("default", "")).toBe("default");
});
