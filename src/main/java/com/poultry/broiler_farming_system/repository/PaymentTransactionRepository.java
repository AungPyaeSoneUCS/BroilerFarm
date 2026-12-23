package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.dto.analytics.LocationRevenueRow;
import com.poultry.broiler_farming_system.dto.report.AdminAuditFarmerBreakdownRow;
import com.poultry.broiler_farming_system.dto.report.AdminAuditRevenueByTypeRow;
import com.poultry.broiler_farming_system.dto.report.AdminAuditStatusCountRow;
import com.poultry.broiler_farming_system.entity.PaymentTransaction;
import com.poultry.broiler_farming_system.entity.enums.PaymentStatus;
import com.poultry.broiler_farming_system.entity.enums.PaymentType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    List<PaymentTransaction> findByUserIdOrderByTransactionTimestampDesc(Long userId);

    List<PaymentTransaction> findAllByOrderByTransactionTimestampDesc();

    // Backs the sidebar's pending-payments badge. Every admin page polls this,
    // so it counts in SQL rather than reusing listForAdmin() -- which would
    // load and map every transaction in the system just to size one number.
    long countByStatus(PaymentStatus status);

    // Used by PaymentTransactionServiceImpl.requireNoBlockingRegistrationPayment
    // to check both blocking conditions for a new BATCH_REGISTRATION
    // submission: an existing PENDING request, or an APPROVED one while the
    // batch is still ACTIVE (see that method's Javadoc for the full rule).
    boolean existsByBatchIdAndPaymentTypeAndStatus(Long batchId, PaymentType paymentType, PaymentStatus status);

    // Aggregate DTO projections for AdminAuditReportService -- deliberately
    // group-by/SUM/COUNT in SQL rather than loading every PaymentTransaction
    // entity in the period and aggregating in Java, per the same
    // "don't load full entities to aggregate" principle the location
    // analytics endpoints follow (AdminLocationAnalyticsController).

    @Query("SELECT new com.poultry.broiler_farming_system.dto.report.AdminAuditRevenueByTypeRow(" +
            "pt.paymentType, SUM(pt.amount), COUNT(pt)) " +
            "FROM PaymentTransaction pt " +
            "WHERE pt.status = com.poultry.broiler_farming_system.entity.enums.PaymentStatus.APPROVED " +
            "AND pt.transactionTimestamp >= :from AND pt.transactionTimestamp < :to " +
            "GROUP BY pt.paymentType")
    List<AdminAuditRevenueByTypeRow> revenueByTypeBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("SELECT new com.poultry.broiler_farming_system.dto.report.AdminAuditStatusCountRow(" +
            "pt.status, COUNT(pt)) " +
            "FROM PaymentTransaction pt " +
            "WHERE pt.transactionTimestamp >= :from AND pt.transactionTimestamp < :to " +
            "GROUP BY pt.status")
    List<AdminAuditStatusCountRow> statusCountsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("SELECT new com.poultry.broiler_farming_system.dto.report.AdminAuditFarmerBreakdownRow(" +
            "pt.user.id, pt.user.username, pt.user.fullName, SUM(pt.amount), COUNT(pt)) " +
            "FROM PaymentTransaction pt " +
            "WHERE pt.status = com.poultry.broiler_farming_system.entity.enums.PaymentStatus.APPROVED " +
            "AND pt.transactionTimestamp >= :from AND pt.transactionTimestamp < :to " +
            "GROUP BY pt.user.id, pt.user.username, pt.user.fullName " +
            "ORDER BY SUM(pt.amount) DESC NULLS LAST")
    List<AdminAuditFarmerBreakdownRow> farmerBreakdownBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    // All-time (no date range) revenue by the payer's normalized location --
    // see UserRepository.countUsersByLocationAccountTypeAndRole for the
    // normalization rule. Backs AdminLocationAnalyticsController, distinct
    // from the date-ranged admin PDF report queries above.
    @Query("SELECT new com.poultry.broiler_farming_system.dto.analytics.LocationRevenueRow(" +
            "COALESCE(NULLIF(UPPER(TRIM(pt.user.location)), ''), 'UNSPECIFIED'), SUM(pt.amount), COUNT(pt)) " +
            "FROM PaymentTransaction pt " +
            "WHERE pt.status = com.poultry.broiler_farming_system.entity.enums.PaymentStatus.APPROVED " +
            "GROUP BY COALESCE(NULLIF(UPPER(TRIM(pt.user.location)), ''), 'UNSPECIFIED')")
    List<LocationRevenueRow> revenueByLocation();

    // Readable-rejection probe for a reused transfer reference. The UNIQUE index
    // from db/migration/payment_transaction_last6.sql is what actually makes
    // duplicates impossible -- two farmers submitting the same number in the
    // same instant can both pass this check. Belt and braces, same as
    // MarketplaceOrderRepository.existsByTransactionLast6.
    boolean existsByTransactionLast6(String transactionLast6);
}