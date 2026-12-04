package dev.payflow.visa;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class VisaConfigTest {
    private final VisaConfig config = new VisaConfig();

    @Test void disabledVisaDoesNotRequireCredentials() {
        assertDoesNotThrow(() -> config.visaSandboxGateway(new VisaProperties(false, "", "", "")));
    }

    @Test void enabledVisaFailsFastWhenCredentialsAreMissingOrMalformed() {
        assertThrows(IllegalStateException.class,
            () -> config.visaSandboxGateway(new VisaProperties(true, "merchant", "key", "not-base64!")));
    }
}
