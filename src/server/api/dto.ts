/* Exact Java DTO key shapes consumed by the legacy front-end scripts. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const d = (v: unknown): number | null => (v == null ? null : Number(v));
const s = (v: unknown): string | null => (v == null ? null : String(v));
const dt = (v: unknown): string | null => (v == null ? null : new Date(v as string).toISOString().replace(/\.\d{3}Z$/, ""));
const date = (v: unknown): string | null => (v == null ? null : new Date(v as string).toISOString().slice(0, 10));

export function profileResponse(u: Row) {
  return {
    id: d(u.id), fullName: u.fullName, username: u.username, email: u.email,
    phoneNumber: u.phoneNumber, profileImageUrl: u.profileImageUrl ?? null,
    role: u.role, location: u.location ?? null,
  };
}

export function paymentMethodResponse(m: Row) {
  return {
    id: d(m.id), methodName: m.methodName, accountName: m.accountName ?? null,
    accountNumber: m.accountNumber, displayOrder: d(m.displayOrder),
  };
}

export function notificationResponse(n: Row) {
  return {
    id: d(n.id), type: n.type, titleEn: n.titleEn, titleMy: n.titleMy,
    messageEn: n.messageEn, messageMy: n.messageMy, isRead: Boolean(n.isRead),
    relatedEntityType: n.relatedEntityType ?? null, relatedEntityId: d(n.relatedEntityId),
    createdAt: dt(n.createdAt),
  };
}

export function appealResponse(a: Row) {
  return {
    id: d(a.id), warningId: d(a.warningId), message: a.message,
    status: a.status, adminResponse: a.adminResponse ?? null,
    createdAt: dt(a.createdAt), resolvedAt: dt(a.resolvedAt),
    resolvedByUsername: a.resolvedByRef?.username ?? null,
  };
}

export function warningWithAppealResponse(w: Row) {
  return {
    id: d(w.id), adminUsername: w.admin?.username ?? "", reason: w.reason,
    createdAt: dt(w.createdAt), appeal: w.appeals?.[0] ? appealResponse(w.appeals[0]) : null,
  };
}

export function feedbackTicketResponse(t: Row) {
  return {
    id: d(t.id), content: t.content, status: t.status,
    rejectReason: t.rejectReason ?? null,
    submittedByFullName: t.submittedBy?.fullName ?? "",
    submittedByProfileImageUrl: t.submittedBy?.profileImageUrl ?? null,
    createdDate: dt(t.createdDate), resolvedDate: dt(t.resolvedDate),
  };
}

export function batchResponse(b: Row) {
  return {
    id: d(b.id), farmerId: d(b.farmerId), farmId: d(b.farmId),
    batchNumber: d(b.batchNumber), batchName: b.batchName ?? null,
    initialChickenCount: d(b.initialChickenCount), cycleDurationDays: d(b.cycleDurationDays),
    isStarted: Boolean(b.isStarted), startDate: date(b.startDate), status: b.status,
    createdDate: dt(b.createdDate), minSellAgeDays: 35,
  };
}

export function farmResponse(f: Row) {
  return {
    id: d(f.id), farmerId: d(f.farmerId), farmName: f.farmName,
    initialChickenCount: d(f.initialChickenCount), createdDate: dt(f.createdDate),
    batches: (f.batches ?? []).map(batchResponse),
  };
}

export function dailyLogResponse(l: Row) {
  return {
    id: d(l.id), batchId: d(l.batchId), batchName: l.batch?.batchName ?? null,
    logDate: date(l.logDate), dailyMortalityCount: d(l.dailyMortalityCount),
    totalRemainingChickenCount: d(l.totalRemainingChickenCount),
  };
}

export function inventoryItemResponse(i: Row) {
  return {
    id: d(i.id), batchId: d(i.batchId), itemName: i.itemName, unit: i.unit,
    quantityInStock: d(i.quantityInStock), updatedAt: dt(i.updatedAt),
  };
}

export function breedResponse(b: Row) {
  return {
    id: d(b.id), name: b.name, origin: b.origin ?? null,
    familyId: d(b.familyId), familyName: b.family?.name ?? null,
    avgMarketWeightKg: d(b.avgMarketWeightKg), growthPeriodDays: d(b.growthPeriodDays),
    fcr: d(b.fcr), description: b.description ?? null, imageUrl: b.imageUrl ?? null,
    status: b.status, createdDate: dt(b.createdDate),
  };
}

export function breedFamilyResponse(f: Row) {
  return {
    id: d(f.id), name: f.name, displayOrder: d(f.displayOrder),
    breedCount: d(f._count?.breeds), createdDate: dt(f.createdDate),
  };
}

export function articleCategoryResponse(c: Row) {
  return {
    id: d(c.id), name: c.name, displayOrder: d(c.displayOrder),
    articleCount: d(c._count?.knowledgePosts), createdDate: dt(c.createdDate),
  };
}

export function knowledgePostResponse(p: Row) {
  return {
    id: d(p.id), categoryId: d(p.categoryId), categoryName: p.category?.name ?? null,
    titleEn: p.titleEn, titleMy: p.titleMy, contentEn: p.contentEn, contentMy: p.contentMy,
    imageUrl: p.knowledgePostImages?.[0]?.imageUrl ?? null,
    documentUrl: p.knowledgePostDocuments?.[0]?.documentUrl ?? null,
  };
}

export function faqResponse(f: Row) {
  return {
    id: d(f.id), question: f.question, answer: f.answer, createdDate: dt(f.createdDate),
  };
}

export function salesPostResponse(p: Row) {
  return {
    id: d(p.id), creatorId: d(p.creatorId), creatorUsername: p.creator?.username ?? "",
    creatorProfileImageUrl: p.creator?.profileImageUrl ?? null,
    title: p.title, description: p.description ?? null, price: d(p.price),
    priceUnit: p.priceUnit, quantity: d(p.quantity), batchId: d(p.batchId),
    batchName: p.batch?.batchName ?? null, farmName: p.batch?.farm?.farmName ?? null,
    farmAddress: p.farmAddress ?? null, averageWeight: d(p.averageWeight),
    weightUnit: p.weightUnit, location: p.location ?? null, photoUrl: p.photoUrl ?? null,
    contactPhone: p.contactPhone ?? null, status: p.status,
    rejectionReason: p.rejectionReason ?? null, createdDate: dt(p.createdDate),
  };
}

export function buyRequestResponse(r: Row) {
  return {
    id: d(r.id), creatorId: d(r.creatorId), creatorUsername: r.creator?.username ?? "",
    creatorProfileImageUrl: r.creator?.profileImageUrl ?? null,
    title: r.title, description: r.description ?? null, quantity: d(r.quantity),
    remainingQuantity: d(r.remainingQuantity ?? r.quantity), sizeWeight: r.sizeWeight ?? null,
    targetPrice: d(r.targetPrice), requiredDate: date(r.requiredDate),
    location: r.location ?? null, photoUrl: r.photoUrl ?? null,
    contactPhone: r.contactPhone ?? null, status: r.status, demandStatus: r.demandStatus,
    fulfilledAt: dt(r.fulfilledAt), offerCount: d(r._count?.buyRequestOffers ?? 0),
    rejectionReason: r.rejectionReason ?? null, createdDate: dt(r.createdDate),
  };
}

export function buyRequestOfferResponse(o: Row) {
  return {
    id: d(o.id), buyRequestId: d(o.buyRequestId), buyRequestTitle: o.buyRequest?.title ?? "",
    farmerId: d(o.farmerId), farmerUsername: o.farmer?.username ?? "",
    farmerProfileImageUrl: o.farmer?.profileImageUrl ?? null,
    farmerLocation: o.farmer?.location ?? null, farmerPhone: o.farmer?.phoneNumber ?? null,
    batchId: d(o.batchId), batchName: o.batch?.batchName ?? null,
    farmAddress: o.farmAddress ?? null, offeredPrice: d(o.offeredPrice),
    priceUnit: o.priceUnit, offeredQuantity: d(o.offeredQuantity),
    averageWeight: d(o.averageWeight), weightUnit: o.weightUnit,
    totalAmount: d(o.totalAmount ?? Number(o.offeredPrice ?? 0) * Number(o.offeredQuantity ?? 0)),
    message: o.message ?? null, status: o.status,
    sellerPaymentMethods: (o.sellerPaymentMethods ?? []).map(paymentMethodResponse),
    respondedAt: dt(o.respondedAt), createdDate: dt(o.createdDate),
  };
}

export function marketplaceOrderResponse(o: Row) {
  return {
    id: d(o.id), salesPostId: d(o.salesPostId), buyRequestOfferId: d(o.buyRequestOfferId),
    salesPostTitle: o.salesPost?.title ?? o.buyRequestOffer?.buyRequest?.title ?? "",
    salesPostPhotoUrl: o.salesPost?.photoUrl ?? null,
    salesPostRemainingQuantity: d(o.salesPost?.quantity ?? 0),
    farmName: o.salesPost?.batch?.farm?.farmName ?? null,
    sellerId: d(o.sellerId), sellerUsername: o.seller?.username ?? "",
    sellerPhone: o.seller?.phoneNumber ?? null,
    buyerId: d(o.buyerId), buyerUsername: o.buyer?.username ?? "",
    buyerName: o.buyerName, buyerPhone: o.buyerPhone, buyerLocation: o.buyerLocation ?? null,
    quantity: d(o.quantity), averageWeight: d(o.averageWeight), weightUnit: o.weightUnit,
    unitPrice: d(o.unitPrice), priceUnit: o.priceUnit, totalAmount: d(o.totalAmount),
    paymentMethodName: o.paymentMethodName ?? null,
    paymentAccountNumber: o.paymentAccountNumber ?? null,
    paymentScreenshotUrl: o.paymentScreenshotUrl ?? null,
    transactionLast6: o.transactionLast6 ?? null,
    paymentSlips: (o.marketplaceOrderPaymentSlips ?? []).map((s: Row) => ({
      id: d(s.id), sequenceNo: d(s.sequenceNo), transferAmount: d(s.transferAmount),
      transactionReference: s.transactionReference, slipImageUrl: s.slipImageUrl,
    })),
    status: o.status, rejectionReason: o.rejectionReason ?? null,
    seenBySeller: Boolean(o.seenBySeller), responseSeenByBuyer: Boolean(o.responseSeenByBuyer),
    orderedAt: dt(o.orderedAt), respondedAt: dt(o.respondedAt),
  };
}

export function paymentTransactionResponse(t: Row) {
  return {
    id: d(t.id), userId: d(t.userId), userUsername: t.user?.username ?? "",
    userFullName: t.user?.fullName ?? "", userProfileImageUrl: t.user?.profileImageUrl ?? null,
    batchId: d(t.batchId), batchName: t.batch?.batchName ?? null,
    paymentType: t.paymentType, paymentMethod: t.paymentMethod ?? null,
    paymentPhoneNumber: t.paymentPhoneNumber ?? null,
    postingExtensionDurationMonths: d(t.postingExtensionDurationMonths),
    transactionLast6: t.transactionLast6 ?? null, screenshotUrl: t.screenshotUrl,
    status: t.status, transactionTimestamp: dt(t.transactionTimestamp),
    reviewedByAdminId: d(t.reviewedByAdminId), reviewedAt: dt(t.reviewedAt),
    amount: d(t.amount), rejectionReason: t.rejectionReason ?? null,
  };
}

export function paymentChannelResponse(c: Row) {
  return {
    id: d(c.id), methodName: c.methodName, phoneNumber: c.phoneNumber,
    isActive: Boolean(c.isActive), displayOrder: d(c.displayOrder),
  };
}

export function premiumFeeTierResponse(t: Row) {
  return {
    id: d(t.id), minChickenCount: d(t.minChickenCount), maxChickenCount: d(t.maxChickenCount),
    feeAmount: d(t.feeAmount), updatedAt: dt(t.updatedAt),
  };
}

export function postFeePackageResponse(p: Row) {
  return {
    id: d(p.id), packageName: p.packageName, durationMonths: d(p.durationMonths),
    feeAmount: d(p.feeAmount), isActive: Boolean(p.isActive), displayOrder: d(p.displayOrder),
  };
}

export function licenseResponse(l: Row) {
  const allocated = (l.farms ?? []).reduce((a: number, f: Row) => a + Number(f.initialChickenCount ?? 0), 0);
  const capacity = d(l.capacity) ?? 0;
  const daysUntilExpiry = Math.ceil((new Date(l.expiryDate).getTime() - Date.now()) / 86400000);
  return {
    id: d(l.id), farmerId: d(l.farmerId), farmerFullName: l.farmer?.fullName ?? "",
    farmerUsername: l.farmer?.username ?? "", farmerProfileImageUrl: l.farmer?.profileImageUrl ?? null,
    licenseNo: l.licenseNo, region: l.region, address: l.address ?? null,
    capacity, allocatedCapacity: allocated, remainingCapacity: Math.max(0, capacity - allocated),
    issueDate: date(l.issueDate), expiryDate: date(l.expiryDate), daysUntilExpiry,
    documentUrl: l.documentUrl ?? null, status: l.status,
    rejectionReason: l.rejectionReason ?? null, versionNo: d(l.versionNo),
    canStartNewBatch: l.status === "ACTIVE" && daysUntilExpiry > 0 && allocated < capacity,
    hasPendingRenewal: (l.licenseRenewalRequests ?? []).some((r: Row) => r.status === "PENDING"),
    hasPendingCapacityChange: (l.licenseCapacityChangeRequests ?? []).some((r: Row) => r.status === "PENDING"),
    farmCount: (l.farms ?? []).length,
  };
}

export function adminUserSummaryResponse(u: Row) {
  return {
    id: d(u.id), profileToken: String(u.id), fullName: u.fullName, username: u.username,
    email: u.email, phoneNumber: u.phoneNumber, location: u.location ?? null,
    profileImageUrl: u.profileImageUrl ?? null, role: u.role, accountType: u.accountType,
    isBanned: Boolean(u.isBanned), isFlaggedForReview: Boolean(u.isFlaggedForReview),
    createdDate: dt(u.createdDate), warningCount: d(u._count?.userWarnings ?? 0),
  };
}

export function groupChatResponse(g: Row) {
  return {
    id: d(g.id), groupName: g.groupName, imageUrl: g.imageUrl ?? null,
    createdById: d(g.createdById), createdByUsername: g.createdBy?.username ?? "",
    memberCount: d(g._count?.groupChatMembers ?? 0),
    lastMessage: g.groupChatMessages?.[0]
      ? { id: d(g.groupChatMessages[0].id), content: g.groupChatMessages[0].content,
          senderUsername: g.groupChatMessages[0].sender?.username ?? "",
          sentAt: dt(g.groupChatMessages[0].sentAt) }
      : null,
    createdDate: dt(g.createdDate),
  };
}

export function groupChatMessageResponse(m: Row) {
  return {
    id: d(m.id), groupChatId: d(m.groupChatId), senderId: d(m.senderId),
    senderUsername: m.sender?.username ?? "", senderProfileImageUrl: m.sender?.profileImageUrl ?? null,
    content: m.content, sentAt: dt(m.sentAt),
  };
}

export function chatMessageResponse(m: Row) {
  return {
    id: d(m.id), senderId: d(m.senderId), receiverId: d(m.receiverId),
    senderUsername: m.sender?.username ?? "", receiverUsername: m.receiver?.username ?? "",
    content: m.content, isRead: Boolean(m.isRead), sentAt: dt(m.sentAt),
  };
}
