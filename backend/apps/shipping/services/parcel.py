from dataclasses import dataclass


@dataclass(frozen=True)
class Parcel:
    """Physical size of everything shipped together: grams and centimetres."""

    weight_grams: int
    length_cm: int
    width_cm: int
    height_cm: int
