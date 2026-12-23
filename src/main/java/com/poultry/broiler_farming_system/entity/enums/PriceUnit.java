package com.poultry.broiler_farming_system.entity.enums;

// What a sell post's / offer's price is quoted per: PER_VISS (တစ်ပိဿာဈေး) or
// PER_BIRD (တစ်ကောင်ဈေး). Determines how an order's total is computed:
// total = quantity * pricePerUnit for PER_BIRD; for PER_VISS the buyer's
// quantity is bird count and the displayed unit price is per viss, so the
// order captures the agreed unit price and total as entered/negotiated.
public enum PriceUnit {
    PER_VISS,
    PER_BIRD
}
