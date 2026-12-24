import { prisma } from "@/server/db/prisma";

const DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const MYANMAR_MONTHS = [
  "ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်",
  "ဇူလိုင်", "သြဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ",
];
const FEED_LABELS_MY: Record<string, string> = {
  CHICK_FEED: "ကြက်ငယ်စာ",
  GROWER_FEED: "ကြီးထွားစာ",
  BROILER_LAYER_FEED: "ကြက်ကြီးစာ",
};

export function toMyanmarDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => DIGITS[Number(d)]);
}

function groupThousands(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatCount(value: number): string {
  return toMyanmarDigits(groupThousands(String(Math.round(value))));
}

export function formatDecimal(value: number): string {
  const fixed = Number(value.toFixed(2));
  const [intPart, decPart] = String(fixed).split(".");
  return toMyanmarDigits(groupThousands(intPart) + (decPart ? "." + decPart : ""));
}

export function formatCurrencyMMK(value: number): string {
  const fixed = (Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  return `${toMyanmarDigits(groupThousands(intPart) + "." + decPart)} ကျပ်`;
}

export function formatDateTimeMy(date: Date): string {
  const day = formatCount(date.getDate());
  const month = MYANMAR_MONTHS[date.getMonth()];
  const year = formatCount(date.getFullYear());
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${year} ခုနှစ်၊ ${month}လ ${day} ရက် ${toMyanmarDigits(`${hh}:${mm}`)} နာရီ`;
}

const num = (v: unknown): number => (v == null ? 0 : Number(v));

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

export type VoucherRow = {
  nameMy: string;
  qtyMy: string;
  priceMy: string;
  lineCostMy: string;
};

export type VoucherModel = {
  locked: boolean;
  farmName: string;
  batchNumberMy: string;
  farmerName: string;
  generatedAtMy: string;
  chickCountMy: string;
  pricePerChickMy: string;
  chickCostMy: string;
  feedRows: VoucherRow[];
  feedTotalMy: string;
  medicineRows: VoucherRow[];
  medicineTotalMy: string;
  grandTotalMy: string;
};

/** EstimationVoucherService.buildVoucherModel(batchId, farmerId) parity. */
export async function buildVoucherModelForFarmer(
  batchId: bigint,
  farmerId: bigint,
): Promise<VoucherModel | null> {
  const batch = await prisma.batch.findUnique({
    where: { id: batchId },
    include: { farmer: { select: { fullName: true } } },
  });
  if (!batch || batch.farmerId !== farmerId) return null;
  const chickCount = batch.initialChickenCount ?? 0;
  if (chickCount <= 0) return null;

  const [base, lockedFeed, lockedMedicines, allMedicines] = await Promise.all([
    prisma.estimationBaseConfig.findUnique({ where: { id: 1n } }),
    prisma.estimationBatchFeedPrice.findUnique({ where: { batchId } }),
    prisma.estimationBatchMedicinePrice.findMany({
      where: { batchId },
      include: { medicineConfig: true },
    }),
    prisma.estimationMedicineConfig.findMany({ orderBy: { medicineName: "asc" } }),
  ]);
  if (!base) return null;

  const locked = lockedFeed !== null;
  const benchmark = num(base.benchmarkBatchSize);
  const pricePerChick = locked
    ? num(lockedFeed.estimatedPricePerChick ?? base.pricePerChick)
    : num(base.pricePerChick);
  const chickCost = pricePerChick * chickCount;

  const feedSpecs = [
    { type: "CHICK_FEED", bagsPer1000: num(base.chickFeedBagsPer1000), price: num(locked ? lockedFeed.chickFeedPricePerBag : base.chickFeedPricePerBag) },
    { type: "GROWER_FEED", bagsPer1000: num(base.growerFeedBagsPer1000), price: num(locked ? lockedFeed.growerFeedPricePerBag : base.growerFeedPricePerBag) },
    { type: "BROILER_LAYER_FEED", bagsPer1000: num(base.broilerLayerFeedBagsPer1000), price: num(locked ? lockedFeed.finisherFeedPricePerBag : base.broilerLayerFeedPricePerBag) },
  ];
  const feedRows: VoucherRow[] = feedSpecs.map((spec) => {
    const bags = Math.ceil((spec.bagsPer1000 * chickCount) / 1000 * 10000) / 10000;
    return {
      nameMy: FEED_LABELS_MY[spec.type] ?? spec.type,
      qtyMy: formatDecimal(bags),
      priceMy: formatCurrencyMMK(spec.price),
      lineCostMy: formatCurrencyMMK(bags * spec.price),
    };
  });
  const feedTotalNumeric = feedSpecs.reduce((acc, spec) => {
    const bags = Math.ceil((spec.bagsPer1000 * chickCount) / 1000 * 10000) / 10000;
    return acc + bags * spec.price;
  }, 0);

  const medSpecs = locked
    ? lockedMedicines.map((mp) => ({
        name: mp.medicineConfig.medicineName,
        baselineVolume: num(mp.medicineConfig.adminBaselineVolume),
        volumePerBottle: num(mp.medicineConfig.volumePerBottle),
        price: num(mp.retailPricePerBottle),
      }))
    : allMedicines.map((med) => ({
        name: med.medicineName,
        baselineVolume: num(med.adminBaselineVolume),
        volumePerBottle: num(med.volumePerBottle),
        price: num(med.pricePerUnit),
      }));

  const medicineRows: VoucherRow[] = medSpecs.map((spec) => {
    let bottles = 0;
    if (spec.baselineVolume && spec.volumePerBottle > 0 && benchmark > 0) {
      const volumeNeeded = Math.round((spec.baselineVolume * chickCount) / benchmark * 10000) / 10000;
      bottles = Math.ceil(volumeNeeded / spec.volumePerBottle);
    }
    return {
      nameMy: spec.name,
      qtyMy: formatDecimal(bottles),
      priceMy: formatCurrencyMMK(spec.price),
      lineCostMy: formatCurrencyMMK(bottles * spec.price),
    };
  });
  const medicineTotalNumeric = medSpecs.reduce((acc, spec) => {
    let bottles = 0;
    if (spec.baselineVolume && spec.volumePerBottle > 0 && benchmark > 0) {
      const volumeNeeded = Math.round((spec.baselineVolume * chickCount) / benchmark * 10000) / 10000;
      bottles = Math.ceil(volumeNeeded / spec.volumePerBottle);
    }
    return acc + bottles * spec.price;
  }, 0);

  return {
    locked,
    farmName: batch.batchName ?? "",
    batchNumberMy: batch.batchNumber != null ? formatCount(batch.batchNumber) : "-",
    farmerName: batch.farmer.fullName,
    generatedAtMy: formatDateTimeMy(new Date()),
    chickCountMy: formatCount(chickCount),
    pricePerChickMy: formatCurrencyMMK(pricePerChick),
    chickCostMy: formatCurrencyMMK(chickCost),
    feedRows,
    feedTotalMy: formatCurrencyMMK(feedTotalNumeric),
    medicineRows,
    medicineTotalMy: formatCurrencyMMK(medicineTotalNumeric),
    grandTotalMy: formatCurrencyMMK(round2(chickCost + feedTotalNumeric + medicineTotalNumeric)),
  };
}
