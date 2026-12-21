package dev.payflow.infra;

import dev.payflow.core.Ledger;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Synthetic data for the public read-only demo login. Off unless PAYFLOW_DEMO_VIEWER_SEED=true. It touches only the
 * {@value #MERCHANT} merchant, named "PayFlow Demo" (its key is registered read-only through PAYFLOW_READONLY_KEYS and given to the
 * dashboard as PAYFLOW_DEMO_VIEWER_API_KEY), so it never reads or writes the operator's merchant, and it does nothing
 * if that merchant already has payments.
 */
@Configuration
@ConditionalOnProperty(name = "payflow.demo-viewer.seed", havingValue = "true")
public class DemoViewerSeeder {
    static final String MERCHANT = "demo_viewer";

    @Bean ApplicationRunner seedDemoViewer(JdbcTemplate jdbc, Ledger ledger, TransactionTemplate tx) {
        return args -> tx.executeWithoutResult(ignored -> {
            // Key bootstrap may have created the merchant first, named after its id; only that default name is replaced.
            jdbc.update("""
                INSERT INTO merchants (id, display_name) VALUES (?, 'PayFlow Demo')
                ON CONFLICT (id) DO UPDATE SET display_name = 'PayFlow Demo' WHERE merchants.display_name = merchants.id""", MERCHANT);
            Long count = jdbc.queryForObject("SELECT count(*) FROM payments WHERE merchant_id=?", Long.class, MERCHANT);
            if (count != null && count > 0) return;
            DemoSeeder.insertHistory(jdbc, ledger, MERCHANT);
        });
    }
}
