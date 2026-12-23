package com.poultry.broiler_farming_system.util;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Converts Western (Arabic) digits 0-9 into Myanmar digits ၀-၉ for display,
 * and provides ready-made currency/date formatters that produce
 * Myanmar-digit output. Use these ONLY at the presentation layer (JSP /
 * response DTOs meant for direct display) -- never store Myanmar digits in
 * the database or use them in calculations.
 *
 * Usage in a JSP (via EL, since these are static methods):
 *   <%@ page import="com.poultry.broiler_farming_system.util.MyanmarNumberUtils" %>
 *   ${MyanmarNumberUtils.toMyanmarDigits(batch.chickenCount)}
 *
 * or, better, expose a small EL function library (see step 4) so you can
 * write:
 *   <mm:number value="${batch.chickenCount}"/>
 */
public final class MyanmarNumberUtils {

    private static final char[] DIGIT_MAP = {
            '\u1040', // 0 -> ၀
            '\u1041', // 1 -> ၁
            '\u1042', // 2 -> ၂
            '\u1043', // 3 -> ၃
            '\u1044', // 4 -> ၄
            '\u1045', // 5 -> ၅
            '\u1046', // 6 -> ၆
            '\u1047', // 7 -> ၇
            '\u1048', // 8 -> ၈
            '\u1049'  // 9 -> ၉
    };

    private static final String[] MYANMAR_MONTHS = {
            "ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်",
            "ဇူလိုင်", "သြဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"
    };

    private MyanmarNumberUtils() {
    }

    /** Converts any string's 0-9 characters to Myanmar digits; non-digits pass through unchanged. */
    public static String toMyanmarDigits(String input) {
        if (input == null) return "";
        StringBuilder sb = new StringBuilder(input.length());
        for (char c : input.toCharArray()) {
            if (c >= '0' && c <= '9') {
                sb.append(DIGIT_MAP[c - '0']);
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    public static String toMyanmarDigits(long value) {
        return toMyanmarDigits(Long.toString(value));
    }

    public static String toMyanmarDigits(int value) {
        return toMyanmarDigits(Integer.toString(value));
    }

    // ---------------------------------------------------------------------
    // Myanmar -> Latin (the INBOUND direction).
    //
    // Everything above turns stored numbers into Myanmar digits for display.
    // These do the reverse, and exist for exactly one purpose: normalizing
    // what a user typed before it reaches a numeric field. The rule from this
    // class's header still holds -- Myanmar digits never reach the database.
    // Wired in globally by MyanmarNumeralModule (JSON bodies) and
    // MyanmarNumberConverterFactory (form/query binding).
    // ---------------------------------------------------------------------

    /** True if the string contains at least one Myanmar digit (U+1040-U+1049). */
    public static boolean containsMyanmarDigits(String input) {
        if (input == null) return false;
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            if (c >= '၀' && c <= '၉') return true;
        }
        return false;
    }

    /**
     * Converts Myanmar digits ၀-၉ back to ASCII 0-9. Every other character --
     * including Myanmar letters -- passes through untouched, so this is safe
     * to call on a mixed string, though it is only ever *meant* to be called
     * on something destined for a numeric field.
     */
    public static String toLatinDigits(String input) {
        if (input == null) return null;
        StringBuilder sb = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            if (c >= '၀' && c <= '၉') {
                sb.append((char) ('0' + (c - '၀')));
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    /**
     * Normalizes a user-entered numeric string into something
     * Integer/BigDecimal can parse: Myanmar digits become ASCII, surrounding
     * whitespace goes, and thousands separators are dropped.
     *
     * The comma strip matters because formatDecimal()/formatCount() above
     * render numbers as "၁,၂၃၄" -- so a value this app displayed, copied by
     * the user straight back into a form, arrives with a comma in it. Without
     * this it would be rejected as unparseable.
     *
     * Returns null for null/blank input, which lets callers treat "field left
     * empty" and "field absent" identically.
     */
    public static String normalizeNumericInput(String input) {
        if (input == null) return null;
        String normalized = toLatinDigits(input).trim().replace(",", "");
        return normalized.isEmpty() ? null : normalized;
    }

    /**
     * Formats a BigDecimal with thousands separators (e.g. 12,345.50)
     * then converts the digits to Myanmar script, keeping the Western
     * comma/decimal-point punctuation (this matches how Myanmar digits are
     * conventionally displayed in commerce -- punctuation stays Latin).
     */
    public static String formatDecimal(BigDecimal value) {
        if (value == null) return toMyanmarDigits("0");
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.ENGLISH);
        DecimalFormat df = new DecimalFormat("#,##0.##", symbols);
        return toMyanmarDigits(df.format(value));
    }

    /** Currency-style: always 2 decimal places, e.g. "၁,၂၃၄.၅၀ ကျပ်" */
    public static String formatCurrencyMMK(BigDecimal value) {
        if (value == null) value = BigDecimal.ZERO;
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.ENGLISH);
        DecimalFormat df = new DecimalFormat("#,##0.00", symbols);
        return toMyanmarDigits(df.format(value)) + " ကျပ်";
    }

    /** Whole-number formatting for counts (chick count, bag count, bottle count). */
    public static String formatCount(long value) {
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.ENGLISH);
        DecimalFormat df = new DecimalFormat("#,##0", symbols);
        return toMyanmarDigits(df.format(value));
    }

    /** e.g. "၂၀၂၆ ခုနှစ်၊ ဇူလိုင်လ ၂၂ ရက်" */
    public static String formatDate(LocalDate date) {
        if (date == null) return "";
        String day = toMyanmarDigits(String.valueOf(date.getDayOfMonth()));
        String month = MYANMAR_MONTHS[date.getMonthValue() - 1];
        String year = toMyanmarDigits(String.valueOf(date.getYear()));
        return year + " ခုနှစ်၊ " + month + "လ " + day + " ရက်";
    }

    /** Same as formatDate but appends Myanmar-digit HH:mm, e.g. "...၂၂ ရက် ၁၄:၀၅" */
    public static String formatDateTime(LocalDateTime dateTime) {
        if (dateTime == null) return "";
        String datePart = formatDate(dateTime.toLocalDate());
        String timePart = toMyanmarDigits(dateTime.format(DateTimeFormatter.ofPattern("HH:mm")));
        return datePart + " " + timePart + " နာရီ";
    }
}