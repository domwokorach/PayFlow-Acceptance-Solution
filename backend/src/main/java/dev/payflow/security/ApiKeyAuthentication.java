package dev.payflow.security;

import java.util.List;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * Authenticated caller: a merchant identified by a valid, unrevoked API key. Every key can read; only a key that is
 * not read-only also holds SCOPE_WRITE, which SecurityConfig requires for every request that is not GET/HEAD/OPTIONS.
 */
public final class ApiKeyAuthentication extends AbstractAuthenticationToken {
    private final String merchantId;
    public ApiKeyAuthentication(String merchantId) { this(merchantId, false); }
    public ApiKeyAuthentication(String merchantId, boolean readOnly) {
        super(readOnly
            ? List.of(new SimpleGrantedAuthority("ROLE_MERCHANT"), new SimpleGrantedAuthority("SCOPE_READ"))
            : List.of(new SimpleGrantedAuthority("ROLE_MERCHANT"), new SimpleGrantedAuthority("SCOPE_READ"), new SimpleGrantedAuthority("SCOPE_WRITE")));
        this.merchantId = merchantId;
        setAuthenticated(true);
    }
    public String merchantId() { return merchantId; }
    @Override public Object getPrincipal() { return merchantId; }
    @Override public Object getCredentials() { return ""; } // the key is never retained
}
