package com.poultry.broiler_farming_system.service.notification;

import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// Daily check: notifies any user whose posting-extension privilege
// (User.postingExtensionExpiry) is exactly DAYS_AHEAD days from expiring.
// Fires through the existing
// NotificationService.notifyPostingExtensionExpiringSoon, which already
// handles the localized EN/MY message and the Paid-farmer
// notification-settings opt-out -- this class only finds who to notify and
// when.
//
// Deliberately NOT @Transactional here: notifyPostingExtensionExpiringSoon
// has its own write transaction, and wrapping this method in a read-only
// one risks the nested write joining a read-only connection on some JDBC
// drivers.
//
// REQUIRES @EnableScheduling on your main @SpringBootApplication class (or
// any @Configuration class) -- Spring does not process @Scheduled methods
// without it:
//
//   @EnableScheduling
//   @SpringBootApplication
//   public class BroilerFarmingSystemApplication { ... }
@Component
@RequiredArgsConstructor
@Slf4j
public class PostingExtensionExpiryNotifier {

    private static final int DAYS_AHEAD = 7;

    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // Runs once daily at 08:00 server time. Cron: second minute hour
    // day-of-month month day-of-week.
    @Scheduled(cron = "0 0 8 * * *")
    public void notifyExpiringSoon() {
        LocalDate targetDate = LocalDate.now().plusDays(DAYS_AHEAD);
        LocalDateTime startOfDay = targetDate.atStartOfDay();
        LocalDateTime endOfDay = targetDate.plusDays(1).atStartOfDay();

        List<User> expiringUsers = userRepository.findByPostingExtensionExpiryBetween(startOfDay, endOfDay);
        log.info("Posting-extension expiry check: {} user(s) expiring on {}", expiringUsers.size(), targetDate);

        for (User user : expiringUsers) {
            notificationService.notifyPostingExtensionExpiringSoon(user, targetDate, DAYS_AHEAD);
        }
    }
}