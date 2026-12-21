package dev.payflow.infra;

import static org.junit.jupiter.api.Assertions.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * The public demo login against the real backend over HTTP: synthetic data on "PayFlow Demo" only, a read-only key that
 * cannot write by any route or header, no view of other merchants, and an unaffected operator key.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {"payflow.reconciler.enabled=false", "payflow.demo-api-key=operator-key-for-test-0001",
        "payflow.read-only-keys=demo_viewer=viewer-key-for-test-00001", "payflow.demo-viewer.seed=true"})
class DemoViewerSeederIntegrationTest {
    @Container static PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17-alpine");
    @DynamicPropertySource static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", pg::getJdbcUrl);
        r.add("spring.datasource.username", pg::getUsername);
        r.add("spring.datasource.password", pg::getPassword);
    }
    static final String OPERATOR = "operator-key-for-test-0001", VIEWER = "viewer-key-for-test-00001";
    static final String PAYMENT = "{\"amountMinor\":1234,\"currency\":\"GBP\",\"simulateDecline\":false}";

    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    final HttpClient http = HttpClient.newHttpClient();

    HttpResponse<String> call(String method, String path, String key, String body) throws Exception {
        return call(method, path, "X-Api-Key", key, body);
    }
    HttpResponse<String> call(String method, String path, String header, String key, String body) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).header("Content-Type", "application/json")
            .header("Idempotency-Key", "k_" + UUID.randomUUID().toString().replace("-", ""))
            .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (key != null) b.header(header, "Authorization".equals(header) ? "Bearer " + key : key);
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }
    long count(String sql) { return jdbc.queryForObject(sql, Long.class); }

    @Test void seedsOnlyTheNamedDemoMerchant() {
        assertEquals(52, count("SELECT count(*) FROM payments WHERE merchant_id='demo_viewer'"));
        assertEquals(0, count("SELECT count(*) FROM payments WHERE merchant_id='demo_merchant' AND created_at < now() - interval '1 hour'"));
        assertEquals(0, count("SELECT count(*) FROM payments WHERE provider<>'SIMULATED'"));
        assertEquals("PayFlow Demo", jdbc.queryForObject("SELECT display_name FROM merchants WHERE id='demo_viewer'", String.class));
        assertEquals(1, count("SELECT count(*) FROM api_keys WHERE merchant_id='demo_viewer' AND read_only AND revoked_at IS NULL"));
        assertEquals(0, count("SELECT count(*) FROM api_keys WHERE merchant_id<>'demo_viewer' AND read_only"));
    }

    @Test void viewerCanReadItsOwnSyntheticData() throws Exception {
        for (String path : new String[] {"/api/v1/payments", "/api/v1/dashboard/summary", "/api/v1/reconciliation", "/api/v1/merchants"})
            assertEquals(200, call("GET", path, VIEWER, null).statusCode(), path);
        String id = jdbc.queryForObject("SELECT id::text FROM payments WHERE merchant_id='demo_viewer' LIMIT 1", String.class);
        assertEquals(200, call("GET", "/api/v1/payments/" + id, VIEWER, null).statusCode());
    }

    @Test void viewerCannotWriteByAnyRouteMethodOrHeader() throws Exception {
        String id = jdbc.queryForObject("SELECT id::text FROM payments WHERE merchant_id='demo_viewer' AND status='AUTHORIZED' LIMIT 1", String.class);
        long payments = count("SELECT count(*) FROM payments"), refunds = count("SELECT count(*) FROM refunds");
        String name = jdbc.queryForObject("SELECT display_name FROM merchants WHERE id='demo_viewer'", String.class);
        String[][] attempts = {
            {"POST", "/api/v1/payments", PAYMENT}, {"POST", "/api/v1/payments/" + id + "/capture", "{}"},
            {"POST", "/api/v1/payments/" + id + "/refunds", "{\"amountMinor\":100}"}, {"POST", "/api/v1/payments/" + id + "/reconcile", "{}"},
            {"PATCH", "/api/v1/merchants/demo_viewer", "{\"displayName\":\"Hijacked\"}"}, {"PUT", "/api/v1/payments/" + id, "{}"},
            {"DELETE", "/api/v1/payments/" + id, null}, {"POST", "/api/v1/not-a-route-yet", "{}"}};
        for (String header : new String[] {"X-Api-Key", "X-Demo-Api-Key", "Authorization"})
            for (String[] a : attempts) {
                HttpResponse<String> r = call(a[0], a[1], header, VIEWER, a[2]);
                assertEquals(403, r.statusCode(), header + " " + a[0] + " " + a[1]);
                assertTrue(r.body().contains("read-only"), r.body());
            }
        assertEquals(payments, count("SELECT count(*) FROM payments"));
        assertEquals(refunds, count("SELECT count(*) FROM refunds"));
        assertEquals(name, jdbc.queryForObject("SELECT display_name FROM merchants WHERE id='demo_viewer'", String.class));
    }

    @Test void viewerAndOperatorNeverSeeEachOther() throws Exception {
        HttpResponse<String> created = call("POST", "/api/v1/payments", OPERATOR, PAYMENT);
        assertEquals(201, created.statusCode(), created.body());
        String operatorPayment = created.body().replaceAll(".*\"id\":\"([0-9a-f-]{36})\".*", "$1");
        String viewerPayment = jdbc.queryForObject("SELECT id::text FROM payments WHERE merchant_id='demo_viewer' LIMIT 1", String.class);

        assertEquals(404, call("GET", "/api/v1/payments/" + operatorPayment, VIEWER, null).statusCode());
        assertFalse(call("GET", "/api/v1/payments", VIEWER, null).body().contains(operatorPayment));
        assertEquals(404, call("GET", "/api/v1/payments/" + viewerPayment, OPERATOR, null).statusCode());
        assertFalse(call("GET", "/api/v1/payments", OPERATOR, null).body().contains(viewerPayment));
        // Merchant list is scoped to the caller, and the operator cannot edit the demo merchant either.
        assertFalse(call("GET", "/api/v1/merchants", VIEWER, null).body().contains("demo_merchant"));
        assertFalse(call("GET", "/api/v1/merchants", OPERATOR, null).body().contains("PayFlow Demo"));
        assertNotEquals(200, call("PATCH", "/api/v1/merchants/demo_viewer", OPERATOR, "{\"displayName\":\"Hijacked\"}").statusCode());
    }

    @Test void operatorKeepsFullAccessAndUnknownKeysStayRejected() throws Exception {
        assertEquals(201, call("POST", "/api/v1/payments", OPERATOR, PAYMENT).statusCode());
        assertEquals(200, call("PATCH", "/api/v1/merchants/demo_merchant", OPERATOR, "{\"businessName\":\"Operator Ltd\"}").statusCode());
        assertEquals(401, call("GET", "/api/v1/payments", "not-a-real-key-0000000", null).statusCode());
        assertEquals(401, call("POST", "/api/v1/payments", null, PAYMENT).statusCode());
    }
}
