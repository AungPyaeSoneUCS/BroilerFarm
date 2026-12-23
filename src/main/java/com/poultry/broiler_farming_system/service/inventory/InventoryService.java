package com.poultry.broiler_farming_system.service.inventory;

import com.poultry.broiler_farming_system.entity.InventoryItem;

import java.math.BigDecimal;
import java.util.List;

public interface InventoryService {

    // Adds stock, creating the (batch, itemName) row on first use. callerId
    // must own the batch (or be an Admin).
    InventoryItem restock(Long callerId, Long batchId, String itemName, String unit, BigDecimal quantityToAdd);

    // callerId must own the batch (or be an Admin).
    List<InventoryItem> listForBatch(Long callerId, Long batchId);
}
