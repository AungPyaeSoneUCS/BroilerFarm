package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * A knowledge-article category (ကြက်ရောဂါလမ်းညွှန်, အကြံပြုချက်, ...).
 *
 * <p>A table rather than an enum, for the same reason {@link BreedFamily} is:
 * the admin adds a category from the Articles page and it has to appear as a
 * filter tab straight away, on the farmer and buyer guides too. The old
 * {@code KnowledgePostType} enum needed a code change, a rebuild and a
 * redeploy per category, which is exactly what this replaces.
 *
 * <p>The name is the display label and is stored in Burmese -- there is no
 * separate code column, because a code would only be useful to code that
 * hard-codes a category, and nothing may do that.
 */
@Entity
@Table(
        name = "article_categories",
        uniqueConstraints = @UniqueConstraint(name = "uk_article_categories_name", columnNames = "name")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class ArticleCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    /** Unique so the tab strip can never show the same category twice. */
    @Column(nullable = false, length = 100)
    private String name;

    /**
     * Left-to-right position in the filter tab strip. Ties break on name, so
     * leaving every category at 0 still gives a stable (alphabetical) order
     * rather than whatever the database happens to return.
     */
    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;
}
