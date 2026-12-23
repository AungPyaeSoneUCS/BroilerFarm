package com.poultry.broiler_farming_system.dto.dailylog;

import java.time.LocalDate;

// submitted=false, log=null means today's daily log for this batch is still
// outstanding -- the frontend uses this to show a warning before the 18:00
// SMS reminder fires.
public record DailyLogTodayStatusResponse(
        Long batchId,
        LocalDate date,
        boolean submitted,
        DailyLogResponse log,

        /**
         * The count today's mortality is subtracted FROM: the most recent
         * previous log's remaining count, or the batch's initialChickenCount
         * when no log exists yet. Null only when the batch has neither.
         *
         * <p>Served from here because the daily-log form was deriving it
         * client-side and getting it wrong. It set the baseline synchronously
         * from initialChickenCount, then fired loadTodayStatus() and
         * loadHistory() in parallel and let whichever finished last decide the
         * answer -- so on a slow history response the farmer watched
         * "ကျန်ရှိကြက်" auto-fill from the INITIAL count, with every earlier
         * day's mortality silently added back. It also fell back to a
         * hard-coded 3000 when initialChickenCount was null, inventing a flock
         * size out of nothing. One authoritative number from the server ends
         * both.
         *
         * <p>NOT sale-adjusted, and it must not be: the daily log is the
         * flock's mortality record, and the invariant DailyLogServiceImpl
         * enforces is that remaining never exceeds the previous remaining.
         * Netting sales off here would book sold birds as dead. Birds present
         * (alive minus sold) is a different number for a different job.
         */
        Integer baselineCount
) {
}
