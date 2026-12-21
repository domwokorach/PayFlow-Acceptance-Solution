package dev.payflow.security;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.jdbc.core.JdbcTemplate;

class ApiKeyPolicyTest {
    private final ApiKeyBootstrap bootstrap = new ApiKeyBootstrap();

    @Test
    void rejectsShortKeyWhenStrongKeysAreRequired() {
        var runner = bootstrap.registerConfiguredKeys(mock(JdbcTemplate.class), "short-key", "", "", true);
        assertThrows(IllegalArgumentException.class, () -> runner.run(new DefaultApplicationArguments()));
    }

    @Test
    void rejectsLocalDefaultWhenStrongKeysAreRequired() {
        var runner = bootstrap.registerConfiguredKeys(mock(JdbcTemplate.class), "local-only-change-me", "", "", true);
        assertThrows(IllegalArgumentException.class, () -> runner.run(new DefaultApplicationArguments()));
    }
}
